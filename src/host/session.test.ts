//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { describe, expect, it } from "vitest";

import { webEntropy } from "../adapters/browser";
import { SignOnNeeded, TabSession, type Clock, type Issuer, type Locks, type Tokens } from "./session";

function memory(items = new Map<string, string>()): Storage & { items: Map<string, string> } {
	return {
		items,
		get length() {
			return items.size;
		},
		clear: () => items.clear(),
		getItem: key => items.get(key) ?? null,
		key: index => [...items.keys()][index] ?? null,
		removeItem: key => void items.delete(key),
		setItem: (key, value) => void items.set(key, value),
	};
}

// The browser's locks, shared by every tab of the test: a lock is held by the tab that took it
// until that tab closes.
class FakeLocks {
	readonly held = new Map<string, number>();

	tab(id: number): Locks {
		return {
			hold: async name => {
				const holder = this.held.get(name);
				if (holder !== undefined && holder !== id) return false;
				this.held.set(name, id);
				return true;
			},
		};
	}

	close(id: number) {
		for (const [name, holder] of this.held) if (holder === id) this.held.delete(name);
	}
}

class FakeIssuer implements Issuer {
	refreshed: string[] = [];
	revoked: string[] = [];
	private _next = 0;
	hold: Promise<void> | undefined;
	refuse = false;

	async refresh(token: string): Promise<Tokens> {
		this.refreshed.push(token);
		await this.hold;
		if (this.refuse) throw new Error("invalid_grant");
		this._next += 1;
		return { access: `access-${this._next}`, refresh: `refresh-${this._next}`, expiresAt: clock.time + 60_000 };
	}

	async revoke(token: string): Promise<void> {
		this.revoked.push(token);
	}
}

const clock = { time: 1_000_000, now: () => clock.time } satisfies Clock & { time: number };
const BASE = "/zones-admin/";
const WAIT = 500;

function tab(storage: Storage, locks: FakeLocks, id: number, issuer: Issuer | null = new FakeIssuer()) {
	return new TabSession({ base: BASE, storage, locks: locks.tab(id), clock, entropy: webEntropy, issuer, wait: WAIT });
}

const lughTokens = (): Tokens => ({ access: "access-0", refresh: "refresh-0", idToken: "id-0", expiresAt: clock.time + 60_000 });

describe("a tab's sign-on", () => {
	it("is kept for the tab, under a key that carries the base, and a reload keeps it with no sign-on", async () => {
		const storage = memory();
		const locks = new FakeLocks();
		const first = tab(storage, locks, 1);
		expect(await first.start()).toBe(false);
		await first.keep(lughTokens());
		expect([...storage.items.keys()].every(key => key.includes(BASE))).toBe(true);

		locks.close(1);
		const reloaded = tab(storage, locks, 1);
		expect(await reloaded.start()).toBe(true);
		expect(await reloaded.accessToken()).toBe("access-0");
	});

	it("keeps two admins on one origin apart", async () => {
		const storage = memory();
		const locks = new FakeLocks();
		await tab(storage, locks, 1).keep(lughTokens());
		const other = new TabSession({ base: "/other/", storage, locks: locks.tab(2), clock, entropy: webEntropy, issuer: null, wait: WAIT });
		expect(await other.start()).toBe(false);
	});

	it("refreshes an access token that has run out, once for many asking at once", async () => {
		const storage = memory();
		const issuer = new FakeIssuer();
		const session = tab(storage, new FakeLocks(), 1, issuer);
		await session.keep(lughTokens());
		clock.time += 61_000;
		expect(await Promise.all([session.accessToken(), session.accessToken()])).toEqual(["access-1", "access-1"]);
		expect(issuer.refreshed).toEqual(["refresh-0"]);
	});

	it("needs a sign-on when the token has run out and there is no refresh token, as with a password", async () => {
		const session = tab(memory(), new FakeLocks(), 1, null);
		await session.keep({ access: "by-password", expiresAt: clock.time + 1000 });
		expect(await session.accessToken()).toBe("by-password");
		clock.time += 2000;
		await expect(session.accessToken()).rejects.toThrow(SignOnNeeded);
	});

	it("needs a sign-on, and keeps nothing, when Lugh refuses the refresh", async () => {
		const storage = memory();
		const issuer = new FakeIssuer();
		const session = tab(storage, new FakeLocks(), 1, issuer);
		await session.keep(lughTokens());
		clock.time += 61_000;
		issuer.refuse = true;
		await expect(session.accessToken()).rejects.toThrow(SignOnNeeded);
		expect(storage.items.size).toBe(0);
	});
});

describe("a duplicated tab", () => {
	it("is a copy: it drops its copied tokens without revoking them, and the first tab keeps its sign-on", async () => {
		const locks = new FakeLocks();
		const issuer = new FakeIssuer();
		const original = memory();
		const first = tab(original, locks, 1, issuer);
		await first.keep(lughTokens());

		const copied = memory(new Map(original.items));
		const copy = tab(copied, locks, 2, issuer);
		expect(await copy.start()).toBe(false);
		expect(copied.items.size).toBe(0);
		expect(issuer.revoked).toEqual([]);

		clock.time += 61_000;
		expect(await first.accessToken()).toBe("access-1");
	});

	it("signs on afresh and then holds a lock of its own", async () => {
		const locks = new FakeLocks();
		const original = memory();
		await tab(original, locks, 1).keep(lughTokens());
		const copied = memory(new Map(original.items));
		const copy = tab(copied, locks, 2);
		await copy.start();
		await copy.keep({ access: "fresh", refresh: "fresh-r", expiresAt: clock.time + 60_000 });

		locks.close(2);
		const reloaded = tab(copied, locks, 2);
		expect(await reloaded.start()).toBe(true);
		expect(await reloaded.accessToken()).toBe("fresh");
	});

	it("asks the locks to wait, so a page being reloaded that lets go late is not taken for a copy", async () => {
		const storage = memory();
		const waits: number[] = [];
		const session = new TabSession({ base: BASE, storage, locks: { hold: async (_, wait) => (waits.push(wait), true) }, clock, entropy: webEntropy, issuer: null, wait: WAIT });
		await session.keep(lughTokens());
		await new TabSession({ base: BASE, storage, locks: { hold: async (_, wait) => (waits.push(wait), true) }, clock, entropy: webEntropy, issuer: null, wait: WAIT }).start();
		expect(waits.at(-1)).toBe(WAIT);
	});
});

describe("a reload during a refresh", () => {
	it("does not use that refresh token again: the access token while it lasts, then a sign-on", async () => {
		const storage = memory();
		const locks = new FakeLocks();
		const issuer = new FakeIssuer();
		const session = tab(storage, locks, 1, issuer);
		await session.keep({ access: "access-0", refresh: "refresh-0", expiresAt: clock.time + 10_000 });
		clock.time += 9_000;
		let release!: () => void;
		issuer.hold = new Promise(resolve => (release = resolve));
		void session.accessToken().catch(() => undefined);
		await Promise.resolve();
		expect(issuer.refreshed).toEqual(["refresh-0"]);

		// The page is reloaded before the answer comes.
		locks.close(1);
		const reloaded = tab(storage, locks, 1, issuer);
		expect(await reloaded.start()).toBe(true);
		clock.time -= 9_000;
		expect(await reloaded.accessToken()).toBe("access-0");
		clock.time += 20_000;
		await expect(reloaded.accessToken()).rejects.toThrow(SignOnNeeded);
		expect(issuer.refreshed).toEqual(["refresh-0"]);
		release();
	});
});

describe("signing out", () => {
	it("revokes the refresh token at Lugh, keeps nothing, and answers the ID token for Lugh's logout, kept across refreshes", async () => {
		const storage = memory();
		const issuer = new FakeIssuer();
		const session = tab(storage, new FakeLocks(), 1, issuer);
		await session.keep(lughTokens());
		clock.time += 61_000;
		await session.accessToken();
		expect(await session.signOut()).toBe("id-0");
		expect(issuer.revoked).toEqual(["refresh-1"]);
		expect(storage.items.size).toBe(0);
		await expect(session.accessToken()).rejects.toThrow(SignOnNeeded);
	});

	it("keeps nothing even when Lugh cannot be reached", async () => {
		const storage = memory();
		const issuer = new FakeIssuer();
		issuer.revoke = async () => {
			throw new Error("offline");
		};
		const session = tab(storage, new FakeLocks(), 1, issuer);
		await session.keep(lughTokens());
		await session.signOut();
		expect(storage.items.size).toBe(0);
	});
});

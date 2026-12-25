//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import type { Clock, Entropy, Locks } from "../ports";

export type { Clock, Locks } from "../ports";

// A tab's sign-on, for the standalone host (the design's item 10, `tir-admin/docs/admin-base.md`).
// Its tokens, Lugh's included, are kept in session storage for the tab (the maintainer, 2026-12-25),
// under a key carrying the base, so an ordinary reload keeps the sign-on with no redirect and two
// admins on one origin never meet.
//
// Lugh's refresh token works once, and a second use ends the whole sign-on. Two ordinary things
// would do that by accident, and each is noticed:
// - A duplicated tab gets a copy of session storage. A Web Lock, named by a random id kept beside
//   the tokens, is held by the tab that signed on; a tab that finds it still held by another after
//   the wait is a copy, and drops its copied tokens without revoking them.
// - A reload while a refresh is on its way loses the answer. A mark is kept while a refresh runs; a
//   page that finds it does not use that refresh token, and uses the access token while it lasts.

export type Tokens = {
	access: string;
	// Milliseconds since the Unix epoch.
	expiresAt: number;
	// Lugh's; a password's sign-on has none.
	refresh?: string;
	// Lugh's, from the first exchange only, for its logout's id_token_hint.
	idToken?: string;
};

// Lugh, as the session needs it; its real adapter is the host's.
export interface Issuer {
	// Spends `token` for new tokens; throws when Lugh refuses (invalid_grant: the sign-on has ended).
	refresh(token: string): Promise<Tokens>;
	revoke(token: string): Promise<void>;
}

// Thrown when there is no usable token: the shell signs on afresh, back to the same screen.
export class SignOnNeeded extends Error {}

type Kept = { tokens: Tokens; lock: string; refreshing?: boolean };

// A refresh starts this long before the access token ends, so a request does not meet its end.
const EARLY = 5_000;

export type TabSessionParts = {
	base: string;
	storage: Storage;
	locks: Locks;
	clock: Clock;
	entropy: Entropy;
	issuer: Issuer | null;
	// How long another page may hold the lock before this tab counts as a copy (500 ms, Tir Admin's
	// guess, not a measurement).
	wait: number;
};

export class TabSession {
	private readonly _key: string;
	private readonly _parts: TabSessionParts;
	private _refreshing: Promise<string> | undefined;

	constructor(parts: TabSessionParts) {
		this._parts = parts;
		this._key = `tir-admin ${parts.base}`;
	}

	// At the page's start: true when the tab is signed on. A copy's tokens are dropped, unrevoked,
	// and a refresh token whose refresh a reload cut short is not used again.
	async start(): Promise<boolean> {
		const kept = this._read();
		if (!kept) return false;
		if (!(await this._parts.locks.hold(this._lockName(kept.lock), this._parts.wait))) {
			this._parts.storage.removeItem(this._key);
			return false;
		}
		if (kept.refreshing) {
			const { refresh: _spent, ...tokens } = kept.tokens;
			this._write({ tokens, lock: kept.lock });
		}
		return true;
	}

	// After a sign-on, by password or by Lugh: keeps the tokens under a lock of the tab's own.
	async keep(tokens: Tokens): Promise<void> {
		const lock = Array.from(this._parts.entropy.bytes(16), byte => byte.toString(16).padStart(2, "0")).join("");
		await this._parts.locks.hold(this._lockName(lock), this._parts.wait);
		this._write({ tokens, lock });
	}

	// The access token, refreshed when it is ending and a refresh token can be used, one refresh at a
	// time. Throws SignOnNeeded when there is none to give.
	async accessToken(): Promise<string> {
		if (this._refreshing) return this._refreshing;
		const kept = this._read();
		if (!kept) throw new SignOnNeeded("not signed on");
		const { tokens } = kept;
		const canRefresh = tokens.refresh !== undefined && this._parts.issuer !== null;
		if (this._parts.clock.now() < tokens.expiresAt - (canRefresh ? EARLY : 0)) return tokens.access;
		if (!canRefresh) throw new SignOnNeeded("the sign-on has ended");
		this._refreshing = this._refresh(kept).finally(() => {
			this._refreshing = undefined;
		});
		return this._refreshing;
	}

	// Revokes the refresh token at Lugh, which a failure does not hold up, and keeps nothing.
	// Answers the ID token, for Lugh's logout.
	async signOut(): Promise<string | undefined> {
		const kept = this._read();
		this._parts.storage.removeItem(this._key);
		if (kept?.tokens.refresh !== undefined && this._parts.issuer) {
			try {
				await this._parts.issuer.revoke(kept.tokens.refresh);
			} catch {
				// Lugh's logout, next, ends the family with its session.
			}
		}
		return kept?.tokens.idToken;
	}

	private async _refresh(kept: Kept): Promise<string> {
		this._write({ ...kept, refreshing: true });
		let fresh: Tokens;
		try {
			fresh = await (this._parts.issuer as Issuer).refresh(kept.tokens.refresh as string);
		} catch {
			this._parts.storage.removeItem(this._key);
			throw new SignOnNeeded("Lugh ended the sign-on");
		}
		const tokens: Tokens = { access: fresh.access, expiresAt: fresh.expiresAt };
		if (fresh.refresh !== undefined) tokens.refresh = fresh.refresh;
		const idToken = fresh.idToken ?? kept.tokens.idToken;
		if (idToken !== undefined) tokens.idToken = idToken;
		this._write({ tokens, lock: kept.lock });
		return tokens.access;
	}

	private _lockName(lock: string): string {
		return `${this._key} ${lock}`;
	}

	private _read(): Kept | null {
		const text = this._parts.storage.getItem(this._key);
		return text === null ? null : (JSON.parse(text) as Kept);
	}

	private _write(kept: Kept): void {
		this._parts.storage.setItem(this._key, JSON.stringify(kept));
	}
}

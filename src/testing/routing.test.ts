//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { describe, expect, it } from "vitest";

import { afterSignOn, checkRouting, forgedSignOn, hardLink, inAppLink, refresh, RoutingError, trailingSlash, unknownScreen, type RoutedPage, type RoutingCase } from "./routing";

type Faults = {
	deepBlank?: boolean;
	dottedBlank?: boolean;
	trailingDotBlank?: boolean;
	encodedSlashSplit?: boolean;
	reloadToBase?: boolean;
	trailingSlashBlank?: boolean;
	linkDropsBase?: boolean;
	unknownBlank?: boolean;
	signOnToBase?: boolean;
	forgedExchanged?: boolean;
	forgedStays?: boolean;
};

const SCREENS = ["", "topics", "topics/a.b", "zones/example.com.", "zones/0%2F25.2.0.192.in-addr.arpa."];

// A browser page over a pretend admin served under `base`: it draws the screen its path names, asks
// for a sign-on while signed out, and each way it can be wrong is a switch.
class FakePage implements RoutedPage {
	address = "about:blank";
	signedOn = true;
	tokenRequests = 0;
	private readonly _faults: Faults;
	private readonly _base: string;

	constructor(base: string, faults: Faults = {}) {
		this._base = base;
		this._faults = faults;
	}

	// The shell's return from Lugh: with a state it never made, it exchanges nothing and goes to the
	// base.
	async goto(url: string) {
		this.address = url;
		if (!url.startsWith(`${this._base}signed-on?`)) return;
		if (this._faults.forgedExchanged) this.tokenRequests += 1;
		if (!this._faults.forgedStays) this.address = this._base;
	}

	async reload() {
		if (this._faults.reloadToBase) this.address = this._base;
	}

	url() {
		return this.address;
	}

	// What is drawn: the screen's path, "sign on", "not found", or nothing.
	drawn(): string {
		if (!this.address.startsWith(this._base)) return "";
		if (!this.signedOn) return "sign on";
		const sent = this.address.slice(this._base.length);
		if (this._faults.trailingSlashBlank && sent.endsWith("/")) return "";
		const screen = sent.replace(/\/$/, "");
		if (this._faults.encodedSlashSplit && screen.includes("%2F")) return "not found";
		if (!SCREENS.includes(screen)) return this._faults.unknownBlank ? "" : "not found";
		if (this._faults.deepBlank && screen.includes("/")) return "";
		if (this._faults.dottedBlank && /\.[a-z]/.test(screen)) return "";
		if (this._faults.trailingDotBlank && screen.endsWith(".")) return "";
		return screen;
	}

	async click() {
		this.address = this._faults.linkDropsBase ? new URL("/topics", this._base).href : `${this._base}topics`;
	}

	async signOn() {
		this.signedOn = true;
		if (this._faults.signOnToBase) this.address = this._base;
	}
}

const BASE = "http://127.0.0.1:4173/svc/admin/";

const routes: RoutingCase<FakePage> = {
	base: BASE,
	deep: ["topics/a.b", "zones/example.com.", "zones/0%2F25.2.0.192.in-addr.arpa."],
	shows: async (page, screen) => {
		if (page.drawn() !== screen) throw new Error(`drawn: "${page.drawn()}"`);
	},
	follow: async page => page.click(),
	followed: "topics",
	notFound: async page => {
		if (page.drawn() !== "not found") throw new Error(`drawn: "${page.drawn()}"`);
	},
	session: {
		signOut: async page => {
			page.signedOn = false;
		},
		signOn: async page => page.signOn(),
		tokenRequests: page => page.tokenRequests,
	},
};

describe("the routing checks every admin runs", () => {
	it("pass an admin that keeps its base and its screens", async () => {
		await checkRouting(new FakePage(BASE), routes);
	});

	it.each<[string, Faults, (page: FakePage, routes: RoutingCase<FakePage>) => Promise<void>]>([
		["a hard link that draws nothing", { deepBlank: true }, hardLink],
		["a dotted name taken for a file", { dottedBlank: true }, hardLink],
		["a trailing dot dropped", { trailingDotBlank: true }, hardLink],
		["an encoded slash taken for a separator", { encodedSlashSplit: true }, hardLink],
		["a refresh that loses the screen", { reloadToBase: true }, refresh],
		["a trailing slash that loses the screen", { trailingSlashBlank: true }, trailingSlash],
		["a link that leaves the base", { linkDropsBase: true }, inAppLink],
		["an unknown screen that draws nothing", { unknownBlank: true }, unknownScreen],
		["a sign-on that forgets where the person was going", { signOnToBase: true }, afterSignOn],
		["a return from Lugh with a made-up state that asks for a token", { forgedExchanged: true }, forgedSignOn],
		["a return from Lugh with a made-up state that stays where it was", { forgedStays: true }, forgedSignOn],
	])("fail %s", async (_, faults, check) => {
		await expect(check(new FakePage(BASE, faults), routes)).rejects.toThrow(RoutingError);
	});

	it("refuse a case without a dotted name, a trailing dot and an encoded slash, which a careless fallback would pass", async () => {
		await expect(checkRouting(new FakePage(BASE), { ...routes, deep: ["zones/example.com.", "zones/0%2F25"] })).rejects.toThrow(/dotted/);
		await expect(checkRouting(new FakePage(BASE), { ...routes, deep: ["topics/a.b", "zones/0%2F25"] })).rejects.toThrow(/trailing dot/);
		await expect(checkRouting(new FakePage(BASE), { ...routes, deep: ["topics/a.b", "zones/example.com."] })).rejects.toThrow(/%2F/);
	});

	it("run without the sign-on checks for an app that says, in so many words, it has no sign-on", async () => {
		const page = new FakePage(BASE, { signOnToBase: true, forgedExchanged: true });
		await checkRouting(page, { ...routes, session: "none" });
		expect(page.tokenRequests).toBe(0);
	});

	it("refuse to run at the root, where a fixed path would pass unseen", async () => {
		await expect(checkRouting(new FakePage("http://127.0.0.1:4173/"), { ...routes, base: "http://127.0.0.1:4173/" })).rejects.toThrow(/not "\/"/);
	});
});

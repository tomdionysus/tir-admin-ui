//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The real adapters: the browser itself. Nothing else in the library names any of it, and only a
// UI's composition root uses these.

import { bearerStream } from "../lib/eventStream";
import type { Entropy, Events } from "../ports";

export const browserFetch: typeof fetch = (...args) => fetch(...args);

const waiting = {
	after(milliseconds: number, run: () => void) {
		const timer = setTimeout(run, milliseconds);
		return () => clearTimeout(timer);
	},
	chance: () => Math.random(),
};

// Streams of the page's own origin, with its session cookie: for a service's standalone UI.
export const cookieEvents: Events = { ...waiting, open: url => new EventSource(url) };

// Streams signed with a token: for a plugin, whose service is on another origin.
export class BearerEvents implements Events {
	readonly after = waiting.after;
	readonly chance = waiting.chance;
	readonly open: Events["open"];

	constructor(bearer: () => Promise<string>) {
		this.open = bearerStream(browserFetch, bearer);
	}
}

export const copyText = (text: string) => navigator.clipboard.writeText(text);

export const webEntropy: Entropy = {
	bytes: count => crypto.getRandomValues(new Uint8Array(count)),
	sha256: async text => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))),
};

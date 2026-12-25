//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The real adapters: the browser itself. Nothing else in the library names any of it, and only a
// UI's composition root uses these.

import { bearerStream } from "../lib/eventStream";
import type { Clock, Entropy, Events, Locks, Timer } from "../ports";

export const browserFetch: typeof fetch = (...args) => fetch(...args);

export const browserTimer: Timer = {
	after(milliseconds, run) {
		const timer = setTimeout(run, milliseconds);
		return () => clearTimeout(timer);
	},
};

const chance = () => Math.random();

// Streams of the page's own origin, with its session cookie: for a service's standalone UI.
export const cookieEvents: Events = { after: browserTimer.after, chance, open: url => new EventSource(url) };

// Streams signed with a token: for a plugin, whose service is on another origin. `onUnauthorised` is
// told when the service answers 401, with the level of assurance and the oldest sign-on it asks for,
// if it asks for a step-up; `silence` is the longest wait for it to send anything. `longest`, the
// longest event in characters, is unbounded unless given, as it is for the browser's EventSource.
export class BearerEvents implements Events {
	readonly after = browserTimer.after;
	readonly chance = chance;
	readonly open: Events["open"];

	constructor(bearer: () => Promise<string>, onUnauthorised: (acr?: string, maxAge?: number) => void, silence = 60000, longest?: number) {
		this.open = bearerStream({ request: browserFetch, timer: browserTimer, bearer, onUnauthorised, silence, ...(longest !== undefined && { longest }) });
	}
}

export const browserClock: Clock = { now: () => Date.now() };

// The Web Locks API: a lock taken is held until the page closes, and a lock another page holds past
// `wait` is given up on.
export const browserLocks: Locks = {
	hold: (name, wait) =>
		new Promise<boolean>(resolve => {
			navigator.locks
				.request(name, { signal: AbortSignal.timeout(wait) }, () => {
					resolve(true);
					return new Promise<never>(() => undefined);
				})
				.catch(() => resolve(false));
		}),
};

export const copyText =(text: string) => navigator.clipboard.writeText(text);

export const webEntropy: Entropy = {
	bytes: count => crypto.getRandomValues(new Uint8Array(count)),
	sha256: async text => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))),
};

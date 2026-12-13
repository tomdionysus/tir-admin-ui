//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// Server-sent events with a bearer token. The browser's EventSource cannot carry an Authorization
// header, so the stream is read through fetch.

import type { EventStream, Timer } from "../ports";
import { stepUp } from "./challenge";

export type ServerEvent = { name: string; data: string };

// Splits a stream's text into events, whatever the pieces it arrives in. Comments, ids and retry
// times are passed over: useEvents keeps its own time. Given `longest`, it throws rather than hold
// more than that many characters of one event; without it, like the browser's EventSource, it holds
// an event of any length.
export class EventParser {
	private readonly _longest: number;
	private _rest = "";
	private _name = "";
	private _data: string[] = [];
	// The characters in _data, with one for each line's end.
	private _held = 0;

	constructor(longest: number = Infinity) {
		this._longest = longest;
	}

	push(text: string): ServerEvent[] {
		const events: ServerEvent[] = [];
		// A carriage return at the very end may be half of a line's end: it waits for the rest.
		const lines = (this._rest + text).split(/\r\n|\n|\r(?!$)/);
		this._rest = lines.pop() ?? "";
		for (const line of lines) {
			if (line === "") {
				if (this._data.length > 0) events.push({ name: this._name || "message", data: this._data.join("\n") });
				this._name = "";
				this._data = [];
				this._held = 0;
				continue;
			}
			const colon = line.indexOf(":");
			const field = colon < 0 ? line : line.slice(0, colon);
			const value = colon < 0 ? "" : line.slice(colon + 1).replace(/^ /, "");
			if (field === "event") this._name = value;
			if (field === "data") {
				this._data.push(value);
				this._held += value.length + 1;
				this.check(this._held);
			}
		}
		this.check(this._held + this._rest.length);
		return events;
	}

	private check(held: number) {
		if (held > this._longest) throw new Error(`an event longer than ${this._longest} characters`);
	}
}

export type BearerStreams = {
	request: typeof fetch;
	timer: Timer;
	// Answers the token of the moment; asked at each opening.
	bearer: () => Promise<string>;
	// Told when the service answers 401, with the level of assurance and the oldest sign-on it asks for,
	// if it asks for a step-up.
	onUnauthorised: (acr?: string, maxAge?: number) => void;
	// The longest wait, in milliseconds, for the service to send anything at all, a comment included.
	silence: number;
	// The longest event, in characters; without it, an event of any length, as the browser's
	// EventSource takes.
	longest?: number;
};

// Streams signed with a bearer token. One that ends, however it ends, is an error, as it is to an
// EventSource; so is one that falls silent.
export function bearerStream({ request, timer, bearer, onUnauthorised, silence, longest }: BearerStreams): (url: string) => EventStream {
	return url => {
		const stop = new AbortController();
		const target = new EventTarget();
		let closed = false;
		const stream: EventStream = {
			onopen: null,
			onerror: null,
			addEventListener: (name, listener) => target.addEventListener(name, event => listener(event as MessageEvent)),
			close: () => {
				closed = true;
				stop.abort();
			},
		};

		// The wait for a token cannot itself be stopped, so reading is raced against this.
		const stopped = new Promise<never>((_, reject) => stop.signal.addEventListener("abort", () => reject(stop.signal.reason)));
		let cancel = () => {};
		const heard = () => {
			cancel();
			cancel = timer.after(silence, () => stop.abort());
		};

		const read = async () => {
			const headers = { Accept: "text/event-stream", Authorization: `Bearer ${await bearer()}` };
			const answer = await request(url, { headers, credentials: "omit", cache: "no-store", signal: stop.signal });
			if (answer.status === 401) {
				stream.unauthorised = true;
				const asked = stepUp(answer.headers.get("www-authenticate"));
				onUnauthorised(asked?.acr, asked?.maxAge);
			}
			if (!answer.ok || !answer.body || !answer.headers.get("content-type")?.startsWith("text/event-stream")) return;
			heard();
			stream.onopen?.(new Event("open"));
			const parser = new EventParser(longest);
			const reader = answer.body.pipeThrough(new TextDecoderStream()).getReader();
			for (let piece = await reader.read(); !piece.done; piece = await reader.read()) {
				heard();
				for (const { name, data } of parser.push(piece.value)) target.dispatchEvent(new MessageEvent(name, { data }));
			}
		};
		heard();
		Promise.race([read(), stopped])
			.catch(() => {})
			.then(() => {
				cancel();
				// Whatever ended it, nothing more of the answer is read.
				stop.abort();
				if (!closed) stream.onerror?.(new Event("error"));
			});
		return stream;
	};
}

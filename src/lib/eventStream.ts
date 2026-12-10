//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// Server-sent events with a bearer token. The browser's EventSource cannot carry an Authorization
// header, so the stream is read through fetch.

import type { EventStream } from "../ports";

export type ServerEvent = { name: string; data: string };

// Splits a stream's text into events, whatever the pieces it arrives in. Comments, ids and retry
// times are passed over: useEvents keeps its own time.
export class EventParser {
	private _rest = "";
	private _name = "";
	private _data: string[] = [];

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
				continue;
			}
			const colon = line.indexOf(":");
			const field = colon < 0 ? line : line.slice(0, colon);
			const value = colon < 0 ? "" : line.slice(colon + 1).replace(/^ /, "");
			if (field === "event") this._name = value;
			if (field === "data") this._data.push(value);
		}
		return events;
	}
}

// Streams signed with the token `bearer` answers, asked for at each opening. One that ends, however
// it ends, is an error, as it is to an EventSource.
export function bearerStream(request: typeof fetch, bearer: () => Promise<string>): (url: string) => EventStream {
	return url => {
		const stop = new AbortController();
		const target = new EventTarget();
		const stream: EventStream = {
			onopen: null,
			onerror: null,
			addEventListener: (name, listener) => target.addEventListener(name, event => listener(event as MessageEvent)),
			close: () => stop.abort(),
		};

		const read = async () => {
			const headers = { Accept: "text/event-stream", Authorization: `Bearer ${await bearer()}` };
			const answer = await request(url, { headers, credentials: "omit", cache: "no-store", signal: stop.signal });
			if (!answer.ok || !answer.body || !answer.headers.get("content-type")?.startsWith("text/event-stream")) {
				await answer.body?.cancel();
				return;
			}
			stream.onopen?.(new Event("open"));
			const parser = new EventParser();
			const reader = answer.body.pipeThrough(new TextDecoderStream()).getReader();
			for (let piece = await reader.read(); !piece.done; piece = await reader.read()) {
				for (const { name, data } of parser.push(piece.value)) target.dispatchEvent(new MessageEvent(name, { data }));
			}
		};
		read()
			.catch(() => {})
			.then(() => {
				if (!stop.signal.aborted) stream.onerror?.(new Event("error"));
			});
		return stream;
	};
}

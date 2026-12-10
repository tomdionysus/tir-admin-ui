//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { describe, expect, it, vi } from "vitest";

import { bearerStream, EventParser } from "./eventStream";

describe("EventParser", () => {
	const text = ": hello\r\nevent: delivery\r\ndata: {\r\ndata: }\r\n\r\nid: 4\ndata:plain\n\nevent: nothing\n\ndata: last\r\r";
	const events = [
		{ name: "delivery", data: "{\n}" },
		{ name: "message", data: "plain" },
		{ name: "message", data: "last" },
	];

	it("reads the same events whatever the pieces", () => {
		for (const size of [1, 2, 3, 7, text.length]) {
			const parser = new EventParser();
			const seen = [];
			for (let at = 0; at < text.length; at += size) seen.push(...parser.push(text.slice(at, at + size)));
			seen.push(...parser.push(": on\n"));
			expect(seen).toEqual(events);
		}
	});
});

// A service's stream a test writes to, and what was asked for.
function service(status = 200) {
	let body!: ReadableStreamDefaultController<Uint8Array>;
	const asked: RequestInit[] = [];
	const request = (async (_url: RequestInfo | URL, init?: RequestInit) => {
		asked.push(init ?? {});
		const stream = new ReadableStream<Uint8Array>({ start: controller => void (body = controller) });
		return new Response(stream, { status, headers: { "content-type": "text/event-stream" } });
	}) as typeof fetch;
	return { asked, request, write: (text: string) => body.enqueue(new TextEncoder().encode(text)), end: () => body.close() };
}

describe("bearerStream", () => {
	it("signs the request, hands events on, and reports the end as an error", async () => {
		const lir = service();
		const stream = bearerStream(lir.request, async () => "t1")("https://lir.test/events");
		const opened = vi.fn();
		const failed = vi.fn();
		const seen: string[] = [];
		stream.onopen = opened;
		stream.onerror = failed;
		stream.addEventListener("delivery", event => seen.push(event.data));
		await vi.waitFor(() => expect(opened).toHaveBeenCalledTimes(1));
		expect(lir.asked[0].headers).toMatchObject({ Authorization: "Bearer t1" });
		expect(lir.asked[0].credentials).toBe("omit");
		lir.write("event: delivery\ndata: 1\n\n");
		await vi.waitFor(() => expect(seen).toEqual(["1"]));
		expect(failed).not.toHaveBeenCalled();
		lir.end();
		await vi.waitFor(() => expect(failed).toHaveBeenCalledTimes(1));
	});

	it("is an error when refused, or when no token is to be had", async () => {
		const refused = bearerStream(service(401).request, async () => "t1");
		const tokenless = bearerStream(service().request, () => Promise.reject(new Error("signed out")));
		for (const open of [refused, tokenless]) {
			const stream = open("https://lir.test/events");
			const failed = vi.fn();
			stream.onerror = failed;
			await vi.waitFor(() => expect(failed).toHaveBeenCalledTimes(1));
		}
	});

	it("says nothing once closed", async () => {
		const lir = service();
		const stream = bearerStream(lir.request, async () => "t1")("https://lir.test/events");
		const failed = vi.fn();
		stream.onerror = failed;
		await vi.waitFor(() => expect(lir.asked).toHaveLength(1));
		stream.close();
		expect(lir.asked[0].signal?.aborted).toBe(true);
		await Promise.resolve();
		expect(failed).not.toHaveBeenCalled();
	});
});

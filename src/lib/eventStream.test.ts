//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { describe, expect, it, vi } from "vitest";

import { bearerStream, EventParser } from "./eventStream";
import { FakeTimer } from "./fakeTimer";

describe("EventParser", () => {
	const text = ": hello\r\nevent: delivery\r\ndata: {\r\ndata: }\r\n\r\nid: 4\ndata:plain\n\nevent: nothing\n\ndata: last\r\r";
	const events = [
		{ name: "delivery", data: "{\n}" },
		{ name: "message", data: "plain" },
		{ name: "message", data: "last" },
	];

	it("reads the same events whatever the pieces", () => {
		for (const size of [1, 2, 3, 7, text.length]) {
			const parser = new EventParser(100);
			const seen = [];
			for (let at = 0; at < text.length; at += size) seen.push(...parser.push(text.slice(at, at + size)));
			seen.push(...parser.push(": on\n"));
			expect(seen).toEqual(events);
		}
	});

	it("holds no more than its limit, in an unfinished line or an unfinished event", () => {
		expect(() => new EventParser(10).push("data: 123456789")).toThrow(/10 characters/);
		const lines = new EventParser(10);
		lines.push("data: 1234\n");
		expect(() => lines.push("data: 123456\n")).toThrow(/10 characters/);
		// Lines with nothing in them are held too.
		expect(() => new EventParser(10).push("data:\n".repeat(11))).toThrow(/10 characters/);
	});

	it("holds an event of any length when given no limit, as the browser's EventSource does", () => {
		const long = "x".repeat(16 * 1024 * 1024);
		expect(new EventParser().push(`data: ${long}\n\n`)).toEqual([{ name: "message", data: long }]);
	});

	it("starts its count again at each event", () => {
		const parser = new EventParser(10);
		for (let sent = 0; sent < 5; sent++) expect(parser.push("data: 12345\n\n")).toEqual([{ name: "message", data: "12345" }]);
	});
});

// A service's stream a test writes to, and what was asked for.
function service(status = 200, more: Record<string, string> = {}) {
	let body!: ReadableStreamDefaultController<Uint8Array>;
	const asked: RequestInit[] = [];
	const request = (async (_url: RequestInfo | URL, init?: RequestInit) => {
		asked.push(init ?? {});
		const stream = new ReadableStream<Uint8Array>({ start: controller => void (body = controller) });
		return new Response(stream, { status, headers: { "content-type": "text/event-stream", ...more } });
	}) as typeof fetch;
	return { asked, request, write: (text: string) => body.enqueue(new TextEncoder().encode(text)), end: () => body.close() };
}

// A stream of `lir`'s under a test's own time, and what it told its owner.
function open(request: typeof fetch, bearer = async () => "t1") {
	const timer = new FakeTimer();
	const ended = vi.fn();
	const failed = vi.fn();
	const stream = bearerStream({ request, timer, bearer, onUnauthorised: ended, silence: 60000 })("https://lir.test/events");
	stream.onerror = failed;
	return { timer, ended, failed, stream };
}

describe("bearerStream", () => {
	it("signs the request, hands events on, and reports the end as an error", async () => {
		const lir = service();
		const { stream, failed, timer } = open(lir.request);
		const opened = vi.fn();
		const seen: string[] = [];
		stream.onopen = opened;
		stream.addEventListener("delivery", event => seen.push(event.data));
		await vi.waitFor(() => expect(opened).toHaveBeenCalledTimes(1));
		expect(lir.asked[0].headers).toMatchObject({ Authorization: "Bearer t1" });
		expect(lir.asked[0].credentials).toBe("omit");
		lir.write("event: delivery\ndata: 1\n\n");
		await vi.waitFor(() => expect(seen).toEqual(["1"]));
		expect(failed).not.toHaveBeenCalled();
		lir.end();
		await vi.waitFor(() => expect(failed).toHaveBeenCalledTimes(1));
		expect(timer.waiting).toBe(0);
	});

	it("is an error when refused, or when no token is to be had", async () => {
		const refused = open(service(503).request);
		const tokenless = open(service().request, () => Promise.reject(new Error("signed out")));
		for (const { stream, failed, ended } of [refused, tokenless]) {
			await vi.waitFor(() => expect(failed).toHaveBeenCalledTimes(1));
			expect(stream.unauthorised).toBeFalsy();
			expect(ended).not.toHaveBeenCalled();
		}
	});

	it("says so when the service answers 401", async () => {
		const { stream, failed, ended } = open(service(401).request);
		await vi.waitFor(() => expect(failed).toHaveBeenCalledTimes(1));
		expect(stream.unauthorised).toBe(true);
		expect(ended.mock.calls).toEqual([[undefined, undefined]]);
	});

	it("passes on the level a 401 asks for", async () => {
		const acr = "urn:lugh:acr:phr";
		const { stream, failed, ended } = open(service(401, { "www-authenticate": `Bearer error="insufficient_user_authentication", acr_values="${acr}", max_age=300` }).request);
		await vi.waitFor(() => expect(failed).toHaveBeenCalledTimes(1));
		expect(stream.unauthorised).toBe(true);
		expect(ended.mock.calls).toEqual([[acr, 300]]);
	});

	it("is an error after a silence, which anything the service sends puts off", async () => {
		const lir = service();
		const { stream, failed, timer } = open(lir.request);
		const opened = vi.fn();
		const seen: string[] = [];
		stream.onopen = opened;
		stream.addEventListener("message", event => seen.push(event.data));
		await vi.waitFor(() => expect(opened).toHaveBeenCalled());
		timer.step(59999);
		// A comment, as a service sends to keep a quiet stream up; the event after it shows it was read.
		lir.write(": still here\n\ndata: 1\n\n");
		await vi.waitFor(() => expect(seen).toEqual(["1"]));
		timer.step(59999);
		expect(lir.asked[0].signal?.aborted).toBe(false);
		timer.step(1);
		expect(lir.asked[0].signal?.aborted).toBe(true);
		await vi.waitFor(() => expect(failed).toHaveBeenCalledTimes(1));
		expect(timer.waiting).toBe(0);
	});

	it("is an error when no token or no answer comes in that time", async () => {
		const never = () => new Promise<never>(() => {});
		for (const { failed, timer } of [open(service().request, never), open(never as typeof fetch)]) {
			timer.step(60000);
			await vi.waitFor(() => expect(failed).toHaveBeenCalledTimes(1));
		}
	});

	it("is an error, and lets the connection go, when an event is past the limit", async () => {
		const lir = service();
		const timer = new FakeTimer();
		const stream = bearerStream({ request: lir.request, timer, bearer: async () => "t1", onUnauthorised: () => {}, silence: 60000, longest: 10 })("https://lir.test/events");
		const opened = vi.fn();
		const failed = vi.fn();
		stream.onopen = opened;
		stream.onerror = failed;
		await vi.waitFor(() => expect(opened).toHaveBeenCalled());
		lir.write("data: 12345678901234567890");
		await vi.waitFor(() => expect(failed).toHaveBeenCalledTimes(1));
		expect(lir.asked[0].signal?.aborted).toBe(true);
	});

	it("says nothing once closed", async () => {
		const lir = service();
		const { stream, failed, timer } = open(lir.request);
		await vi.waitFor(() => expect(lir.asked).toHaveLength(1));
		stream.close();
		expect(lir.asked[0].signal?.aborted).toBe(true);
		await vi.waitFor(() => expect(timer.waiting).toBe(0));
		expect(failed).not.toHaveBeenCalled();
	});
});

//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { describe, expect, it, vi } from "vitest";

import { ApiClient, ApiError } from "./api";
import { FakeTimer } from "./fakeTimer";

// A service, as a test says it answers, and what was asked of it.
function service(answers: Record<string, () => Response>) {
	const asked: { method: string; url: string; headers: Record<string, string> }[] = [];
	const fetcher = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
		const url = String(input);
		const method = init?.method ?? "GET";
		asked.push({ method, url, headers: (init?.headers ?? {}) as Record<string, string> });
		const answer = answers[`${method} ${url}`];
		if (!answer) return new Response(JSON.stringify({ error: { code: "not_found", message: "no such endpoint" } }), { status: 404, headers: { "content-type": "application/json" } });
		return answer();
	});
	return { fetcher: fetcher as unknown as typeof fetch, asked };
}

const json = (body: unknown, status = 200) => () => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

// A consumer's client: a read, a change, and its session read for the CSRF token.
class Louhi extends ApiClient {
	sessionReads = 0;
	status = async () => (await this.send<{ state: string }>("GET", "/api/status")).value;
	restart = () => this.change<void>("POST", "/api/restart", {});
	protected override async ensureCsrf() {
		this.sessionReads += 1;
		this.setCsrf("t0ken");
	}
}

describe("ApiClient", () => {
	it("puts every path under its base", async () => {
		const { fetcher, asked } = service({ "GET /admin/api/status": json({ state: "up" }) });
		expect((await new Louhi(fetcher, new FakeTimer(), "/admin").status()).state).toBe("up");
		expect(asked[0].url).toBe("/admin/api/status");
	});

	it("reads the session for a CSRF token before the first change, and sends it with each change only", async () => {
		const { fetcher, asked } = service({ "GET /api/status": json({ state: "up" }), "POST /api/restart": () => new Response(null, { status: 204 }) });
		const louhi = new Louhi(fetcher, new FakeTimer());
		await louhi.restart();
		await louhi.restart();
		await louhi.status();
		expect(louhi.sessionReads).toBe(1);
		expect(asked[0].headers["X-CSRF-Token"]).toBe("t0ken");
		expect(asked[2].headers["X-CSRF-Token"]).toBeUndefined();
	});

	it("forgets the token and says so on 401, and passes a 403's code on", async () => {
		const { fetcher } = service({
			"POST /api/restart": json({ error: { code: "unauthorized", message: "signed out" } }, 401),
			"GET /api/status": json({ error: { code: "phr_required", message: "a passkey is needed" } }, 403),
		});
		const louhi = new Louhi(fetcher, new FakeTimer());
		const ended = vi.fn();
		const forbidden = vi.fn();
		louhi.onUnauthorised = ended;
		louhi.onForbidden = forbidden;
		const refused = await louhi.restart().catch(e => e);
		expect(refused).toBeInstanceOf(ApiError);
		expect(refused.status).toBe(401);
		expect(ended).toHaveBeenCalledTimes(1);
		await louhi.restart().catch(() => {});
		expect(louhi.sessionReads).toBe(2);
		await louhi.status().catch(() => {});
		expect(forbidden).toHaveBeenCalledWith("phr_required");
	});

	it("refuses an answer that is not JSON, naming the URL", async () => {
		const { fetcher } = service({ "GET /api/status": () => new Response("<html>a proxy's page</html>", { status: 502, headers: { "content-type": "text/html" } }) });
		const refused = await new Louhi(fetcher, new FakeTimer()).status().catch(e => e);
		expect(refused.code).toBe("not_json");
		expect(refused.message).toContain("/api/status");
	});

	it("says so on a 401 whose answer is not JSON", async () => {
		const bare = () => new Response(null, { status: 401 });
		const broken = () => new Response("{", { status: 401, headers: { "content-type": "application/json" } });
		for (const answer of [bare, broken]) {
			const louhi = new Louhi(service({ "GET /api/status": answer }).fetcher, new FakeTimer());
			const ended = vi.fn();
			louhi.onUnauthorised = ended;
			await expect(louhi.status()).rejects.toThrow();
			expect(ended).toHaveBeenCalledTimes(1);
		}
	});

	it("passes on the level a 401 asks for, once and before the body is read, and nothing for a plain one", async () => {
		const acr = "urn:lugh:acr:phr";
		const stepUp = { "www-authenticate": `Bearer error="insufficient_user_authentication", acr_values="${acr}", max_age=300` };
		const ways: [Record<string, string>, (string | number | undefined)[]][] = [
			[stepUp, [acr, 300]],
			[{ "www-authenticate": 'Bearer error="invalid_token"' }, [undefined, undefined]],
			[{}, [undefined, undefined]],
		];
		for (const [headers, asked] of ways) {
			// The body never ends, so only what is done before reading it is seen.
			const endless = async () => new Response(new ReadableStream(), { status: 401, headers: { "content-type": "application/json", ...headers } });
			const timer = new FakeTimer();
			const louhi = new Louhi(endless as typeof fetch, timer);
			const ended = vi.fn();
			const forbidden = vi.fn();
			louhi.onUnauthorised = ended;
			louhi.onForbidden = forbidden;
			const refused = louhi.status().catch(e => e);
			await vi.waitFor(() => expect(ended).toHaveBeenCalled());
			timer.step(30000);
			await refused;
			expect(ended.mock.calls).toEqual([asked]);
			expect(forbidden).not.toHaveBeenCalled();
		}
	});

	it("gives up at its deadline, on the token, the answer or the answer's body", async () => {
		const never = () => new Promise<never>(() => {});
		const endless = async () => new Response(new ReadableStream(), { headers: { "content-type": "application/json" } });
		const ways: [typeof fetch, (() => Promise<string>)?][] = [[never as typeof fetch], [endless as typeof fetch], [endless as typeof fetch, never]];
		for (const [request, bearer] of ways) {
			const timer = new FakeTimer();
			const asked = new Louhi(request, timer, "", bearer, 5000).status().catch(e => e);
			timer.step(4999);
			expect(timer.waiting).toBe(1);
			timer.step(1);
			const late = await asked;
			expect(late).toBeInstanceOf(ApiError);
			expect([late.status, late.code]).toEqual([0, "timeout"]);
			expect(late.message).toContain("/api/status");
		}
	});

	it("ends the request it gave up on, and leaves no wait behind one that was answered", async () => {
		const signals: (AbortSignal | null | undefined)[] = [];
		const silent = ((_url: RequestInfo | URL, init?: RequestInit) => {
			signals.push(init?.signal);
			return new Promise<never>(() => {});
		}) as typeof fetch;
		const timer = new FakeTimer();
		const asked = new Louhi(silent, timer).status().catch(e => e);
		await vi.waitFor(() => expect(signals).toHaveLength(1));
		timer.step(30000);
		await asked;
		expect(signals[0]?.aborted).toBe(true);

		const { fetcher } = service({ "GET /api/status": json({ state: "up" }) });
		await new Louhi(fetcher, timer).status();
		expect(timer.waiting).toBe(0);
	});

	it("ends a read when its asker no longer wants it", async () => {
		const signals: (AbortSignal | null | undefined)[] = [];
		const silent = ((_url: RequestInfo | URL, init?: RequestInit) => {
			signals.push(init?.signal);
			return new Promise<never>((_, reject) => init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError"))));
		}) as typeof fetch;
		const timer = new FakeTimer();
		const unwanted = new AbortController();
		const asked = new ApiClient(silent, timer).read("/api/status", unwanted.signal).catch(e => e);
		await vi.waitFor(() => expect(signals).toHaveLength(1));
		unwanted.abort();
		expect(signals[0]?.aborted).toBe(true);
		expect(await asked).toBeInstanceOf(DOMException);
		expect(timer.waiting).toBe(0);
	});
});

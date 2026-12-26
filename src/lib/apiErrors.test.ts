//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { describe, expect, it } from "vitest";

import { ApiClient, ApiError, madeOf } from "./api";
import { FakeTimer } from "./fakeTimer";

class Client extends ApiClient {
	put = () => this.change("PUT", "/zones/a", { ttl: 60 });
}

async function refusal(status: number, error: object): Promise<ApiError> {
	const request = (async () => new Response(JSON.stringify({ error }), { status, headers: { "Content-Type": "application/json" } })) as typeof fetch;
	return new Client(request, new FakeTimer(), "https://zones.test", async () => "t").put().then(
		() => {
			throw new Error("no refusal");
		},
		(error: ApiError) => error,
	);
}

// The error table of tir-admin's docs/admin-api.md, as the maintainer ruled it on 2026-12-26.
describe("whether a refused change was made", () => {
	it("was not made after a refusal, a missing majority, or a service too busy or cut off", async () => {
		for (const [status, code] of [
			[400, "invalid"],
			[403, "forbidden"],
			[409, "no_majority"],
			[412, "changed"],
			[412, "zones.not_held"],
			[503, "busy"],
			[503, "unavailable"],
		] as const) {
			expect((await refusal(status, { code, message: "m" })).made, code).toBe("no");
		}
	});

	it("may have been made after a failure, a wait given up, or a change kept by too few, so read before trying again", async () => {
		for (const [status, code] of [
			[500, "internal"],
			[503, "timed_out"],
			[503, "short_of_majority"],
			[503, "zones.something_new"],
			[500, "zones.something_new"],
		] as const) {
			expect((await refusal(status, { code, message: "m" })).made, code).toBe("maybe");
		}
	});

	it("may have been made when the client gave up waiting itself", () => {
		expect(new ApiError(0, "timeout", "gave up").made).toBe("maybe");
	});

	it("may have been made when a 2xx answered something that is not JSON", async () => {
		const request = (async () => new Response("<html>", { status: 200, headers: { "Content-Type": "text/html" } })) as typeof fetch;
		const error = await new Client(request, new FakeTimer(), "https://zones.test", async () => "t").put().catch((e: unknown) => e);
		expect(error).toBeInstanceOf(ApiError);
		expect((error as ApiError).made).toBe("maybe");
	});
});

describe("madeOf, for any error a change throws", () => {
	it("answers the refusal's own word", async () => {
		expect(madeOf(await refusal(409, { code: "no_majority", message: "m" }))).toBe("no");
		expect(madeOf(await refusal(500, { code: "internal", message: "m" }))).toBe("maybe");
	});

	it("answers maybe for a lost connection, broken JSON, or anything else, since nobody knows", async () => {
		const lost = (async () => {
			throw new TypeError("Failed to fetch");
		}) as typeof fetch;
		const broken = (async () => new Response("{", { status: 200, headers: { "Content-Type": "application/json" } })) as typeof fetch;
		for (const request of [lost, broken]) {
			const error = await new Client(request, new FakeTimer(), "https://zones.test", async () => "t").put().catch((e: unknown) => e);
			expect(madeOf(error)).toBe("maybe");
		}
		expect(madeOf("a string")).toBe("maybe");
	});
});

describe("a refusal for too many requests", () => {
	it("says when to try again, in milliseconds, from retry_after_ms beside the code", async () => {
		expect((await refusal(429, { code: "rate_limited", message: "m", retry_after_ms: 1500 })).retryAfterMs).toBe(1500);
	});

	it("says nothing when the service gave no such number", async () => {
		expect((await refusal(429, { code: "rate_limited", message: "m" })).retryAfterMs).toBeUndefined();
		expect((await refusal(429, { code: "rate_limited", message: "m", retry_after_ms: "soon" })).retryAfterMs).toBeUndefined();
		expect((await refusal(429, { code: "rate_limited", message: "m", retry_after_ms: -1 })).retryAfterMs).toBeUndefined();
	});
});

describe("an error's evidence", () => {
	it("is kept as the service gave it, unknown fields and all, for a person to judge by", async () => {
		const evidence = { reachable: 1, needed: 2, members: 3, later: "kept" };
		expect((await refusal(409, { code: "no_majority", message: "m", evidence })).evidence).toEqual(evidence);
	});

	it("is undefined when missing or not an object", async () => {
		expect((await refusal(409, { code: "no_majority", message: "m" })).evidence).toBeUndefined();
		expect((await refusal(409, { code: "no_majority", message: "m", evidence: [1] })).evidence).toBeUndefined();
		expect((await refusal(409, { code: "no_majority", message: "m", evidence: "x" })).evidence).toBeUndefined();
	});
});

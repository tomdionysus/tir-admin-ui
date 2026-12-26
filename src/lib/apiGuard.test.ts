//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { describe, expect, it } from "vitest";

import { ApiClient, ApiError, NOT_HELD, type Guard } from "./api";
import { FakeTimer } from "./fakeTimer";

class Client extends ApiClient {
	put = (guard?: Guard) => this.change("PUT", "/zones/a", { ttl: 60 }, guard);
}

function service(answer: () => Response = () => new Response(null, { status: 204 })) {
	const asked: Record<string, string>[] = [];
	const request = (async (_url: RequestInfo | URL, init?: RequestInit) => {
		asked.push((init?.headers ?? {}) as Record<string, string>);
		return answer();
	}) as typeof fetch;
	return { asked, client: new Client(request, new FakeTimer(), "https://zones.test", async () => "t") };
}

describe("a change's guard (tir-admin's docs/admin-api.md, \"Changes\")", () => {
	it("sends a tag given as text in If-Match, for an object decided by a majority", async () => {
		const { asked, client } = service();
		await client.put('"3"');
		expect(asked[0]).toHaveProperty("If-Match", '"3"');
		expect(asked[0]).not.toHaveProperty("If-Held");
	});

	it("sends a held tag in If-Held and never with If-Match, for an object kept in merged data", async () => {
		const { asked, client } = service();
		await client.put({ held: '"3"' });
		expect(asked[0]).toHaveProperty("If-Held", '"3"');
		expect(asked[0]).not.toHaveProperty("If-Match");
	});

	it("sends neither with no guard, which a merged object allows", async () => {
		const { asked, client } = service();
		await client.put();
		expect(asked[0]).not.toHaveProperty("If-Match");
		expect(asked[0]).not.toHaveProperty("If-Held");
	});

	it("says what not_held means when the service gives no message, and keeps the service's own when it does", async () => {
		const refuse = (error: object) => () =>
			new Response(JSON.stringify({ error }), { status: 412, headers: { "Content-Type": "application/json" } });
		const bare = service(refuse({ code: "zones.not_held" }));
		const given = service(refuse({ code: "zones.not_held", message: "zone a moved on" }));
		await expect(bare.client.put({ held: '"3"' })).rejects.toEqual(new ApiError(412, "zones.not_held", NOT_HELD));
		await expect(given.client.put({ held: '"3"' })).rejects.toThrow("zone a moved on");
		expect(NOT_HELD).toBe("This node holds a different version from the one you were looking at. Reload and try again.");
	});
});

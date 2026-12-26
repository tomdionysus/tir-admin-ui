//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { describe, expect, it } from "vitest";

import { ApiClient } from "./api";
import { FakeTimer } from "./fakeTimer";

class Client extends ApiClient {
	put = () => this.change<unknown>("PUT", "/zones/a", { ttl: 60 });
}

const client = (answer: () => Response) => new Client((async () => answer()) as typeof fetch, new FakeTimer(), "https://zones.test", async () => "t");

// A merged change that reaches fewer nodes than its spread answers 200 with a body where it would
// otherwise answer 204 (the coordinator, 2026-12-26): any 2xx is success.
describe("a change's success", () => {
	it("is a 204 with no body", async () => {
		expect(await client(() => new Response(null, { status: 204 })).put()).toBeUndefined();
	});

	it("is a 200 with a body, which it answers", async () => {
		const body = { name: "a", held: 1, sought: 3 };
		const answer = () => new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
		expect(await client(answer).put()).toEqual(body);
	});

	it("is any 2xx with no body", async () => {
		for (const status of [200, 201, 202]) {
			expect(await client(() => new Response(null, { status })).put(), String(status)).toBeUndefined();
		}
	});
});

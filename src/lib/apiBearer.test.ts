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
	sessions = 0;
	protected async ensureCsrf() {
		this.sessions++;
	}
	rename = () => this.change("PUT", "/things/1", { name: "a" }, '"3"');
}

describe("ApiClient with a bearer token", () => {
	it("signs a change with the token of the moment, and sends no cookie and no CSRF token", async () => {
		const asked: RequestInit[] = [];
		const request = (async (_url: RequestInfo | URL, init?: RequestInit) => {
			asked.push(init ?? {});
			return new Response(null, { status: 204 });
		}) as typeof fetch;
		let token = 0;
		const client = new Client(request, new FakeTimer(), "https://lir.test", async () => `t${++token}`);
		client.setCsrf("c1");
		await client.rename();
		client.setCsrf(undefined);
		await client.rename();

		expect(client.sessions).toBe(0);
		expect(asked.map(init => init.credentials)).toEqual(["omit", "omit"]);
		expect(asked.map(init => (init.headers as Record<string, string>)["Authorization"])).toEqual(["Bearer t1", "Bearer t2"]);
		expect(asked[0].headers).not.toHaveProperty("X-CSRF-Token");
		expect(asked[0].headers).toHaveProperty("If-Match", '"3"');
	});
});

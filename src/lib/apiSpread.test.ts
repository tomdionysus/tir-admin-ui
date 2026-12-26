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
	put = () => this.changeVersioned<unknown>("PUT", "/zones/a", { ttl: 60 }, { held: '"3"' });
	plain = () => this.change<unknown>("PUT", "/zones/a", { ttl: 60 });
}

function answering(status: number, body: unknown, headers: Record<string, string> = {}) {
	const request = (async () =>
		new Response(body === undefined ? null : JSON.stringify(body), {
			status,
			headers: body === undefined ? headers : { "Content-Type": "application/json", ...headers },
		})) as typeof fetch;
	return new Client(request, new FakeTimer(), "https://zones.test", async () => "t");
}

// A merged change that reaches fewer nodes than its spread (tir-admin's docs/admin-api.md,
// "Changes", on its develop at eef040d): a success, on a 200 or 201, with `Tir-Spread: held=<n>, sought=<m>`
// and a top-level "spread": { held, sought } in the body.
describe("a change short of its spread", () => {
	it("hands the body's spread back with the resource, which keeps its own fields", async () => {
		const answer = await answering(200, { name: "a", ttl: 60, spread: { held: 1, sought: 3 } }, { "Tir-Spread": "held=2, sought=5" }).put();
		expect(answer.spread).toEqual({ held: 1, sought: 3 });
		expect(answer.value).toEqual({ name: "a", ttl: 60, spread: { held: 1, sought: 3 } });
	});

	it("reads the header when the body has no spread", async () => {
		expect((await answering(201, { name: "a" }, { "Tir-Spread": "held=2, sought=5" }).put()).spread).toEqual({ held: 2, sought: 5 });
		expect((await answering(200, undefined, { "Tir-Spread": "sought=5,held=2" }).put()).spread).toEqual({ held: 2, sought: 5 });
	});

	it("answers no value when the body holds the spread alone, for a change with no resource to answer", async () => {
		const answer = await answering(200, { spread: { held: 1, sought: 3 } }).put();
		expect(answer.value).toBeUndefined();
		expect(answer.spread).toEqual({ held: 1, sought: 3 });
	});

	it("tells everyone watching, whichever call made the change, so a person learns of it", async () => {
		const shell: unknown[] = [];
		const screen: unknown[] = [];
		const client = answering(200, { name: "a" }, { "Tir-Spread": "held=1, sought=3" });
		client.watchSpread(spread => shell.push(spread));
		const stop = client.watchSpread(spread => screen.push(spread));
		expect(await client.plain()).toEqual({ name: "a" });
		stop();
		await client.put();
		expect(shell).toEqual([
			{ held: 1, sought: 3 },
			{ held: 1, sought: 3 },
		]);
		expect(screen).toEqual([{ held: 1, sought: 3 }]);
		const reached = answering(204, undefined);
		reached.watchSpread(spread => shell.push(spread));
		await reached.plain();
		expect(shell).toHaveLength(2);
	});

	it("has no spread when the change reached it, or the figures are not whole numbers", async () => {
		expect((await answering(204, undefined).put()).spread).toBeUndefined();
		expect((await answering(200, { name: "a" }).put()).spread).toBeUndefined();
		expect((await answering(200, { spread: { held: "1", sought: 3 } }).put()).spread).toBeUndefined();
		expect((await answering(200, undefined, { "Tir-Spread": "held=x, sought=3" }).put()).spread).toBeUndefined();
	});
});

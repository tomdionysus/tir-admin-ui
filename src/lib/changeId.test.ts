//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { Entropy } from "../ports";
import { ApiClient } from "./api";
import { newChangeId, useChangeId } from "./changeId";
import { FakeTimer } from "./fakeTimer";

// Each call gives 16 bytes of one value, the next call the next value.
function counting(): Entropy {
	let next = 0;
	return {
		bytes: count => new Uint8Array(count).fill(next++),
		sha256: async () => new Uint8Array(32),
	};
}

// A creation's Change-Id (Lugh's web standard 1.5): made once per user action, 16 random bytes in
// unpadded base64url, and sent again, same id and same body, on every retry of that action.
describe("a creation's Change-Id", () => {
	it("is 16 bytes of entropy in unpadded base64url", () => {
		const entropy: Entropy = { bytes: count => new Uint8Array(count).fill(0xfb), sha256: async () => new Uint8Array(32) };
		expect(newChangeId(entropy)).toBe("-_v7-_v7-_v7-_v7-_v7-w");
	});

	it("is held while the form is retried, and new when the body changes or another creation starts", () => {
		const entropy = counting();
		const { result, rerender } = renderHook(({ body }) => useChangeId(entropy, body), { initialProps: { body: { name: "a" } as unknown } });
		const first = result.current.id;
		rerender({ body: { name: "a" } });
		expect(result.current.id).toBe(first);
		rerender({ body: { name: "b" } });
		const second = result.current.id;
		expect(second).not.toBe(first);
		act(() => result.current.next());
		expect(result.current.id).not.toBe(second);
		expect(result.current.id).not.toBe(first);
	});

	it("goes as the Change-Id header on a change given one, and on no other", async () => {
		const sent: (string | null)[] = [];
		const request = (async (_url: string, init: RequestInit) => {
			sent.push(new Headers(init.headers).get("Change-Id"));
			return new Response(JSON.stringify({ id: "u1" }), { status: 201, headers: { "Content-Type": "application/json" } });
		}) as typeof fetch;
		class Users extends ApiClient {
			create = (changeId?: string) => this.change<unknown>("POST", "/users", { name: "a" }, undefined, changeId);
		}
		const users = new Users(request, new FakeTimer(), "https://lugh.test", async () => "t");
		await users.create("AAAAAAAAAAAAAAAAAAAAAA");
		await users.create();
		expect(sent).toEqual(["AAAAAAAAAAAAAAAAAAAAAA", null]);
	});
});

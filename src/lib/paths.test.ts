//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { describe, expect, it } from "vitest";

import { BaseError, basePathOf, pathFrom, PathError, readBase } from "./paths";

describe("a screen's or a request's path", () => {
	it("is built from its segments, each encoded, so a value never becomes a separator", () => {
		expect(pathFrom("zones", "0/25.2.0.192.in-addr.arpa.")).toBe("/zones/0%2F25.2.0.192.in-addr.arpa.");
		expect(pathFrom("zones", "example.com.")).toBe("/zones/example.com.");
		expect(pathFrom("topics", "a b?#")).toBe("/topics/a%20b%3F%23");
		expect(pathFrom("zones", "...")).toBe("/zones/...");
		expect(pathFrom()).toBe("/");
	});

	it("refuses a segment that cannot stand in an address", () => {
		for (const bad of ["", ".", ".."]) expect(() => pathFrom("zones", bad)).toThrow(PathError);
	});
});

describe("the base the server writes into the page", () => {
	it("is taken when it is well formed and the address is under it", () => {
		expect(readBase("/zones-admin/", "/zones-admin/zones/example.com.")).toBe("/zones-admin/");
		expect(readBase("/", "/topics")).toBe("/");
		expect(readBase("/a/b.c/", "/a/b.c/")).toBe("/a/b.c/");
	});

	it("is refused when missing, unfilled, malformed, or not the start of the address", () => {
		const cases: [string | null, string][] = [
			[null, "/x/"],
			["%TIR_ADMIN_BASE%", "/x/"],
			["", "/"],
			["x/", "/x/"],
			["/x", "/x/"],
			["//evil.example/", "//evil.example/"],
			["/a/../", "/a/../"],
			["/a/./", "/a/./"],
			["/a b/", "/a b/"],
			["/zones-admin/", "/other/zones"],
			["/zones-admin/", "/zones-adminx/"],
		];
		for (const [meta, path] of cases) expect(() => readBase(meta, path), `${meta} at ${path}`).toThrow(BaseError);
	});

	it("is handed on as a path with no trailing slash, empty at the root", () => {
		expect(basePathOf("/zones-admin/")).toBe("/zones-admin");
		expect(basePathOf("/")).toBe("");
	});
});

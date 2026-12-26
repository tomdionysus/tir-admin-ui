//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { describe, expect, it } from "vitest";

import { BaseError, basePathOf, pathFrom, readBase, segmentOf } from "./paths";

describe("a screen's or a request's path", () => {
	it("is built from its segments, each encoded, so a value never becomes a separator", () => {
		expect(pathFrom("zones", "0/25.2.0.192.in-addr.arpa.")).toBe("/zones/0%2F25.2.0.192.in-addr.arpa.");
		expect(pathFrom("zones", "example.com.")).toBe("/zones/example.com.");
		expect(pathFrom("topics", "a b?#")).toBe("/topics/a%20b%3F%23");
		expect(pathFrom("zones", "...")).toBe("/zones/...");
		expect(pathFrom()).toBe("/");
	});

	it("spells a name no address can hold, empty, \".\" or \"..\", with one \"~\" in front, and every name of that shape the same way", () => {
		const spelt: [string, string][] = [
			["", "~"],
			[".", "~."],
			["..", "~.."],
			["~", "~~"],
			["~.", "~~."],
			["~~..", "~~~.."],
		];
		for (const [name, written] of spelt) expect(pathFrom("zones", name)).toBe(`/zones/${written}`);
	});

	it("leaves every other name as it is, \"~\" or not", () => {
		for (const name of ["~bob", "~~x", "~foo.", "...", "a~", ".~"]) expect(pathFrom("users", name)).toBe(`/users/${encodeURIComponent(name)}`);
	});
});

describe("a segment read back from a path", () => {
	it("is the name it was written from, for every name of up to four characters of \"~\", \".\" and \"a\"", () => {
		const names = [""];
		for (let length = 1; length <= 4; length += 1) for (const name of names.filter(n => n.length === length - 1)) for (const c of ["~", ".", "a"]) names.push(name + c);
		const written = new Set<string>();
		for (const name of names) {
			const segment = pathFrom(name).slice(1);
			expect(segmentOf(decodeURIComponent(segment)), JSON.stringify(name)).toBe(name);
			written.add(segment);
		}
		expect(written.size).toBe(names.length);
	});

	it("takes one \"~\" off only a spelt name, and leaves \"~bob\" and \"~~x\"", () => {
		expect(segmentOf("~")).toBe("");
		expect(segmentOf("~.")).toBe(".");
		expect(segmentOf("~~")).toBe("~");
		expect(segmentOf("~bob")).toBe("~bob");
		expect(segmentOf("~~x")).toBe("~~x");
		expect(segmentOf("example.com.")).toBe("example.com.");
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

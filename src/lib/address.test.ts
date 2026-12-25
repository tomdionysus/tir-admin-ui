//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { describe, expect, it } from "vitest";

import { AddressError, besideModule, fromManifest, manifestBase, pathOf } from "./address";

describe("addresses", () => {
	it("resolve beside a module, at the root and under a prefix alike", () => {
		expect(besideModule("admin.css", "https://lir.example/assets/index-1.js")).toBe("https://lir.example/assets/admin.css");
		expect(besideModule("../fonts/r.woff2", "https://h.example/lir/assets/index-1.js")).toBe("https://h.example/lir/fonts/r.woff2");
	});

	it("never leave the origin, whatever the name or the address it came from", () => {
		for (const name of ["/admin.css", "//evil.example/x.js", "\\\\evil.example/x.js", "https://evil.example/x.js", "javascript:alert(1)"])
			expect(() => besideModule(name, "https://lir.example/assets/index-1.js")).toThrow(AddressError);
		expect(() => fromManifest("//evil.example/x.js", "https://lir.example/.well-known/tir-admin.json")).toThrow(AddressError);
	});

	it("give a directory's path for a router, empty at the root", () => {
		expect(pathOf(besideModule("../", "https://lir.example/assets/index-1.js"))).toBe("");
		expect(pathOf(besideModule("../", "https://h.example/lir/assets/index-1.js"))).toBe("/lir");
	});

	it("resolve a manifest's entries against the service's base", () => {
		expect(manifestBase("https://h.example/lir/.well-known/tir-admin.json").href).toBe("https://h.example/lir/");
		expect(fromManifest("admin/plugin.js", "https://lir.example/.well-known/tir-admin.json")).toBe("https://lir.example/admin/plugin.js");
		expect(fromManifest("admin/plugin.js", "https://h.example/lir/.well-known/tir-admin.json")).toBe("https://h.example/lir/admin/plugin.js");
		expect(fromManifest("/admin/plugin.js", "https://h.example/lir/.well-known/tir-admin.json")).toBe("https://h.example/admin/plugin.js");
		expect(() => fromManifest("/\\evil.example/x.js", "https://lir.example/.well-known/tir-admin.json")).toThrow(AddressError);
		expect(() => manifestBase("https://lir.example/manifest.json")).toThrow(AddressError);
	});
});

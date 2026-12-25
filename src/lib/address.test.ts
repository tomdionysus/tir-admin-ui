//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { describe, expect, it } from "vitest";

import { AddressError, besideModule } from "./address";

describe("addresses", () => {
	it("resolve beside a module, at the root and under a base alike", () => {
		expect(besideModule("admin.css", "https://lir.example/assets/index-1.js")).toBe("https://lir.example/assets/admin.css");
		expect(besideModule("../fonts/r.woff2", "https://h.example/lir/assets/index-1.js")).toBe("https://h.example/lir/fonts/r.woff2");
	});

	it("never leave the origin, whatever the name", () => {
		for (const name of ["/admin.css", "//evil.example/x.js", "\\\\evil.example/x.js", "https://evil.example/x.js", "javascript:alert(1)"])
			expect(() => besideModule(name, "https://lir.example/assets/index-1.js")).toThrow(AddressError);
	});
});

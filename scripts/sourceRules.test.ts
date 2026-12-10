//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { HEADER, headerMissing, reachesOutside, RUNTIME, runtimeMissing } from "./sourceRules.ts";

const root = new URL("../", import.meta.url);
const files = ["src", "scripts"]
	.flatMap(top => readdirSync(new URL(top, root), { recursive: true, encoding: "utf8" }).map(name => `${top}/${name}`))
	.filter(path => /\.(?:ts|tsx|css)$/.test(path))
	.concat("vitest.config.ts")
	.map(path => ({ path, text: readFileSync(new URL(path, root), "utf8") }));

// `index.ts` only names what the library gives, adapters included.
const held = files.filter(({ path }) => path.startsWith("src/") && path !== "src/index.ts" && !/^src\/adapters\/|\.test\.tsx?$|\.css$/.test(path));

describe("the source", () => {
	it("is found", () => {
		expect(held.length).toBeGreaterThan(10);
	});

	it("says whose it is in every file", () => {
		expect(files.filter(({ path, text }) => headerMissing(path, text)).map(({ path }) => path)).toEqual([]);
	});

	it("names the JSX runtime in every file a consumer compiles", () => {
		expect(held.filter(({ path, text }) => runtimeMissing(path, text)).map(({ path }) => path)).toEqual([]);
	});

	it("reaches outside only in the adapters", () => {
		expect(held.map(({ path, text }) => ({ path, reaches: reachesOutside(text) })).filter(each => each.reaches.length > 0)).toEqual([]);
	});
});

describe("the rules", () => {
	it.each([
		"const path = window.location.pathname;",
		'sessionStorage.setItem("a", "b");',
		'await fetch("/api");',
		"const now = Date.now();",
		"setTimeout(poll, 1000);",
		"const id = crypto.randomUUID();",
		"const module = await import(url);",
		'console.log("x");',
		"const mode = import.meta.env.MODE;",
		'import { systemClock } from "../adapters/browser.ts";',
		"let current = 0;",
		"class A { static instance = new A(); }",
	])("catch %s", line => {
		expect(reachesOutside(line)).toHaveLength(1);
	});

	it("leave comments and the domain alone", () => {
		expect(reachesOutside("// fetch(url) is the adapter's\nconst origin = new URL(text).origin;")).toEqual([]);
	});

	it("miss no file without its header", () => {
		expect(headerMissing("a.ts", "export {};")).toBe(true);
		expect(headerMissing("a.ts", `${HEADER}\nexport {};`)).toBe(false);
	});

	it("miss no JSX without its runtime", () => {
		expect(runtimeMissing("a.tsx", `${HEADER}\nexport {};`)).toBe(true);
		expect(runtimeMissing("a.tsx", `${HEADER}\n${RUNTIME}\n\nexport {};`)).toBe(false);
		expect(runtimeMissing("a.ts", `${HEADER}\nexport {};`)).toBe(false);
	});
});

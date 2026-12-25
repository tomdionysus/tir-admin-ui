//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { assumesRoot, HEADER, headerMissing, reachesOutside, routingFaults, RUNTIME, runtimeMissing } from "./sourceRules.ts";

const root = new URL("../", import.meta.url);
const files = ["src", "scripts"]
	.flatMap(top => readdirSync(new URL(top, root), { recursive: true, encoding: "utf8" }).map(name => `${top}/${name}`))
	.filter(path => /\.(?:ts|tsx|css|html)$/.test(path))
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

	it("assumes nowhere that it is at the root of the host, its pages included", () => {
		const shipped = files.filter(({ path }) => path.startsWith("src/") && !/\.test\.tsx?$/.test(path));
		expect(shipped.filter(({ text }) => assumesRoot(text)).map(({ path }) => path)).toEqual([]);
	});

	it("routes by real paths, on the base it is given", () => {
		const shipped = files.filter(({ path }) => path.startsWith("src/") && !/\.test\.tsx?$/.test(path));
		expect(shipped.map(({ path, text }) => ({ path, faults: routingFaults(text) })).filter(each => each.faults.length > 0)).toEqual([]);
	});
});

describe("the routing rule (the maintainer, 2026-12-25: real paths, the base injected)", () => {
	it.each([
		["a hash router", "<HashRouter><App /></HashRouter>"],
		["a hash router", "const router = createHashRouter(routes);"],
		["a query route", 'const screen = params.searchParams.get("route");'],
		["a query route", 'const page = new URLSearchParams(search).get("page");'],
		["a query route", 'navigate("?route=users");'],
		["a hash route", 'navigate("#/users/42");'],
		["a hash route", '<a href="#/users">'],
		["a fixed base", '<BrowserRouter basename="/admin">'],
		["a fixed base", 'createBrowserRouter(routes, { basename: "/lir" });'],
		["a router not on host.basePath", "createBrowserRouter(routes);"],
		["a router not on host.basePath", "<BrowserRouter><App /></BrowserRouter>"],
		["a router not on host.basePath", "createBrowserRouter(routes, { basename: base });"],
	])("catches %s in %s", (what, line) => {
		expect(routingFaults(line)).toContain(what);
	});

	it.each([
		"createBrowserRouter(routes, { basename: host.basePath });",
		"<BrowserRouter basename={host.basePath}>",
		"const router = createMemoryRouter(routes);",
		'<a href="#section-2">In page</a>',
		'const filter = searchParams.get("q");',
	])("leaves %s alone", line => {
		expect(routingFaults(line)).toEqual([]);
	});

	it("catches a root-relative address in a page too", () => {
		expect(assumesRoot('<script type="module" src="/assets/shell.js"></script>')).toBe(true);
		expect(assumesRoot('<link rel="stylesheet" href="/assets/admin.css">')).toBe(true);
	});
});

describe("the root rule", () => {
	it.each([
		'<a href="/topics">',
		"<img src={'/logo.svg'} />",
		'<form action="/session">',
		"background: url(/bg.png);",
		'src: url("/r.woff2");',
		'await fetch("/api/v1/topics");',
		"request.open('GET', '/api/v1/topics');",
		'const url = new URL("/session");',
		'const plugin = await import("/plugin.js");',
		"new EventSource(`/events`);",
		'new WebSocket("/stream");',
		'location.href = "/signed-on";',
		'window.location = "/";',
		'location.assign("/x");',
		'location.replace("/x");',
	])("catches %s", line => {
		expect(assumesRoot(line)).toBe(true);
	});

	it.each([
		'<a href="topics">',
		'<Link to="/topics">',
		'api.get("/api/v1/topics")',
		"background: url(bg.png);",
		'<a href="#top">',
		'new URL("/", base)',
		"fetch(`${apiBase}/api/v1/topics`)",
		'import("./plugin.js")',
	])("leaves %s alone", line => {
		expect(assumesRoot(line)).toBe(false);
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
		expect(headerMissing("a.html", "<!doctype html>\n<html></html>")).toBe(true);
		expect(headerMissing("a.html", `<!doctype html>\n<!--\n${HEADER}-->\n<html></html>`)).toBe(false);
	});

	it("miss no JSX without its runtime", () => {
		expect(runtimeMissing("a.tsx", `${HEADER}\nexport {};`)).toBe(true);
		expect(runtimeMissing("a.tsx", `${HEADER}\n${RUNTIME}\n\nexport {};`)).toBe(false);
		expect(runtimeMissing("a.ts", `${HEADER}\nexport {};`)).toBe(false);
	});
});

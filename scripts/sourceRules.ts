//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The rules the source is held to, as functions over text so that each is proved on a planted
// breach: every file says whose it is, one with JSX
// says how it is compiled, and nothing but the adapters touches what is outside the
// library.

export const HEADER = `//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//
`;

export function headerMissing(path: string, text: string): boolean {
	if (path.endsWith(".html")) return !/^<!doctype html>\n<!--\n/i.test(text) || !text.includes(`<!--\n${HEADER}-->\n`);
	if (!path.endsWith(".css")) return !text.startsWith(HEADER);
	const body = HEADER.trimEnd()
		.split("\n")
		.map(line => ` *${line.slice(2)}`)
		.join("\n");
	return !text.startsWith(`/*\n${body}\n */\n`);
}

// A consumer's Vite 7 compiles the library without the JSX setting of any tsconfig, and its screens then
// look for a global React. Each file that has JSX therefore names the runtime itself, for every compiler.
export const RUNTIME = "/** @jsxRuntime automatic */";

export function runtimeMissing(path: string, text: string): boolean {
	return path.endsWith(".tsx") && !text.startsWith(`${HEADER}\n${RUNTIME}\n`);
}

const OUTSIDE: [string, RegExp][] = [
	["the window or a global of it", /\b(?:window|globalThis|self|document|navigator|location|history)\s*[.[]/],
	["browser storage", /\b(?:sessionStorage|localStorage|indexedDB|caches)\b/],
	["the network", /(?<![#\w])(?:fetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon)/],
	["a clock", /\bDate\.now\b|\bnew Date\(\s*\)|\bperformance\s*\./],
	["a timer", /\b(?:setTimeout|setInterval|requestAnimationFrame|queueMicrotask)\s*\(|\bAbortSignal\.timeout\b/],
	["randomness or digests", /\bMath\.random\b|\bcrypto\s*\./],
	["a module load", /\bimport\s*\(/],
	["the browser's log", /\bconsole\s*\.\w/],
	["the environment", /\bprocess\s*\.|\bimport\.meta\b/],
	["an adapter", /from\s+"[^"]*\/adapters\//],
	["state held by the module", /^(?:export\s+)?(?:let|var)\s/m],
	["state held by the class", /\bstatic\s+(?!readonly\b)[#\w]+\s*(?:[:=;])/],
];

// An address that assumes the root of the host (the maintainer, 2026-12-25), starting "/": a link, a
// source, a form's action or a stylesheet's url(); one handed to fetch, XMLHttpRequest's open, a
// dynamic import, an EventSource or a WebSocket; a URL made with no base; or the page's location set
// to one. A router's `to` is under its basename, and a request's path under its client's base, so
// neither is one.
const Q = "[\"'`]\\/";
const ROOTED = [
	new RegExp(`\\b(?:href|src|action)\\s*=\\s*\\{?\\s*${Q}`),
	/\burl\(\s*["']?\//,
	new RegExp(`(?:\\bfetch|\\bimport|\\bnew\\s+(?:EventSource|WebSocket))\\s*\\(\\s*${Q}`),
	new RegExp(`\\.open\\s*\\(\\s*["'\`]\\w+["'\`]\\s*,\\s*${Q}`),
	/\bnew\s+URL\s*\(\s*(["'`])\/[^"'`]*\1\s*\)/,
	new RegExp(`\\blocation(?:\\.href)?\\s*=\\s*${Q}`),
	new RegExp(`\\blocation\\.(?:assign|replace)\\s*\\(\\s*${Q}`),
];

const uncommented = (text: string) =>
	text
		.replace(/\/\*[\s\S]*?\*\//g, "")
		.replace(/<!--[\s\S]*?-->/g, "")
		.replace(/^\s*\/\/.*$/gm, "");

export function assumesRoot(text: string): boolean {
	const code = uncommented(text);
	return ROOTED.some(pattern => pattern.test(code));
}

// Routing (the maintainer, 2026-12-25): "Proper grown up RESTful paths, no amateur-hour hash or query
// routing, real paths, path base injection". A screen is a real path, never a fragment or a query
// value, and a browser router stands on the base the shell hands over, `host.basePath`, never on a
// fixed one. A fragment for a place in the page ("#section-2") and a query for a filter are not
// routes. A memory router, as tests use, has no address and is left alone.
const ROUTING: [string, RegExp][] = [
	["a hash router", /\b(?:HashRouter|createHashRouter)\b/],
	["a query route", /\.get\(\s*["'`](?:route|page|screen|view|path)["'`]\s*\)|["'`]\?(?:route|page|screen|view|path)=/],
	["a hash route", /["'`]#\//],
	["a fixed base", /\bbasename\s*[:=]\s*\{?\s*["'`]/],
];
const BROWSER_ROUTER = /\b(?:createBrowserRouter|BrowserRouter)\b/;
const ON_BASE_PATH = /\bbasename\s*[:=]\s*\{?\s*[\w.]*\bbasePath\b/;

export function routingFaults(text: string): string[] {
	const code = uncommented(text);
	const faults = ROUTING.filter(([, pattern]) => pattern.test(code)).map(([what]) => what);
	if (BROWSER_ROUTER.test(code) && !ON_BASE_PATH.test(code)) faults.push("a router not on host.basePath");
	return faults;
}

// What is wrong with a file that is neither an adapter nor a test.
export function reachesOutside(text: string): string[] {
	const code = text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
	return OUTSIDE.filter(([, pattern]) => pattern.test(code)).map(([what]) => what);
}

//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The routing checks every admin's gate runs over its built admin (the maintainer, 2026-12-25: "real
// paths, path base injection, refreshes work properly, hard linking works properly. No
// exceptions."). One set, here, so no project writes its own.
//
// Each takes a browser page (Playwright's Page fits) and the project's case: the base it is served
// under, which must not be "/", where a fixed path would pass unseen; deep screens that include a
// dotted name ("a.b"), a trailing dot ("example.com.") and an encoded slash ("0%2F25..."), which a
// fallback by extension or a decoding front door would break; and the project's own ways to tell a
// screen is drawn, follow a link, and sign out and on. Each throws a RoutingError saying what broke.

import { segmentOf } from "../lib/paths";

export class RoutingError extends Error {}

// What the checks ask of a browser page.
export type RoutedPage = {
	goto(url: string): Promise<unknown>;
	reload(): Promise<unknown>;
	url(): string;
};

export type RoutingCase<P extends RoutedPage> = {
	// The admin's base, absolute, ending "/", with a path that is not "/".
	base: string;
	// Screens under the base, as sent: one dotted name, one trailing dot, one encoded slash and one
	// spelt name ("~.") at least.
	deep: string[];
	// Resolves once `screen` (one of `deep`, `followed`, or "" for the base's own screen) is drawn,
	// showing `names`, its segments decoded and read back ("zones/~." shows "zones" and "."); rejects
	// if it is not.
	shows(page: P, screen: string, names: string[]): Promise<void>;
	// From the base's own screen, follows a link inside the admin.
	follow(page: P): Promise<void>;
	// Where that link goes, under the base.
	followed: string;
	// Resolves once the plugin's not-found screen is drawn; rejects if it is not.
	notFound(page: P): Promise<void>;
	// The sign-on, or "none", said in so many words, for an app with none (a user app may have none;
	// an admin always has one).
	session: Session<P> | "none";
};

export type Session<P extends RoutedPage> = {
	// Ends the sign-on, and signs on from the sign-on screen.
	signOut(page: P): Promise<void>;
	signOn(page: P): Promise<void>;
	// How many token requests the page has made so far.
	tokenRequests(page: P): number;
};

function valid<P extends RoutedPage>(routes: RoutingCase<P>): void {
	const base = new URL(routes.base);
	if (!routes.base.endsWith("/")) throw new RoutingError(`the base "${routes.base}" must end with "/"`);
	if (base.pathname === "/") throw new RoutingError(`the base must be a path, not "/": a fixed path would pass unseen there`);
	const segments = routes.deep.flatMap(screen => screen.split("/"));
	const spelt = (segment: string) => /^~+\.{0,2}$/.test(decodeURIComponent(segment));
	if (!segments.some(segment => segment.includes(".") && !segment.endsWith("."))) throw new RoutingError("the deep screens need a dotted name, such as a.b");
	// A spelt name ("~." for ".") ends with a dot but is no name with a trailing dot.
	if (!segments.some(segment => segment.length > 1 && segment.endsWith(".") && !spelt(segment))) throw new RoutingError("the deep screens need a trailing dot, such as example.com.");
	if (!routes.deep.some(screen => /%2F/i.test(screen))) throw new RoutingError("the deep screens need an encoded slash, %2F");
	if (!segments.some(spelt)) throw new RoutingError('the deep screens need a spelt name, such as "~." for "."');
}

async function drawn<P extends RoutedPage>(page: P, routes: RoutingCase<P>, screen: string, how: string): Promise<void> {
	const names = screen === "" ? [] : screen.split("/").map(segment => segmentOf(decodeURIComponent(segment)));
	try {
		await routes.shows(page, screen, names);
	} catch (cause) {
		throw new RoutingError(`${how}: "${screen}" is not drawn (${cause instanceof Error ? cause.message : String(cause)})`);
	}
}

function at(page: RoutedPage, expected: string, how: string): void {
	if (page.url() !== expected) throw new RoutingError(`${how}: the address is ${page.url()}, not ${expected}`);
}

// A hard link straight to each deep screen opens it, at the address as it was sent.
export async function hardLink<P extends RoutedPage>(page: P, routes: RoutingCase<P>): Promise<void> {
	valid(routes);
	for (const screen of routes.deep) {
		await page.goto(routes.base + screen);
		await drawn(page, routes, screen, "a hard link");
		at(page, routes.base + screen, `a hard link to "${screen}"`);
	}
}

// A refresh on each deep screen keeps it.
export async function refresh<P extends RoutedPage>(page: P, routes: RoutingCase<P>): Promise<void> {
	valid(routes);
	for (const screen of routes.deep) {
		await page.goto(routes.base + screen);
		await page.reload();
		await drawn(page, routes, screen, "a refresh");
		at(page, routes.base + screen, `a refresh on "${screen}"`);
	}
}

// Each deep screen with a trailing slash opens the same screen, whether the address keeps the slash
// or loses it.
export async function trailingSlash<P extends RoutedPage>(page: P, routes: RoutingCase<P>): Promise<void> {
	valid(routes);
	for (const screen of routes.deep) {
		await page.goto(`${routes.base + screen}/`);
		await drawn(page, routes, screen, "a trailing slash");
		if (page.url() !== `${routes.base + screen}/` && page.url() !== routes.base + screen) at(page, routes.base + screen, `a trailing slash on "${screen}"`);
	}
}

// A link inside the admin keeps the base.
export async function inAppLink<P extends RoutedPage>(page: P, routes: RoutingCase<P>): Promise<void> {
	valid(routes);
	await page.goto(routes.base);
	await routes.follow(page);
	at(page, routes.base + routes.followed, "a link within");
	await drawn(page, routes, routes.followed, "a link within");
}

// A screen nobody has is the plugin's not-found screen, never a blank page.
export async function unknownScreen<P extends RoutedPage>(page: P, routes: RoutingCase<P>): Promise<void> {
	valid(routes);
	const nowhere = "no-such-screen.x/a%2Fb.";
	await page.goto(routes.base + nowhere);
	try {
		await routes.notFound(page);
	} catch (cause) {
		throw new RoutingError(`an unknown screen is not the not-found screen (${cause instanceof Error ? cause.message : String(cause)})`);
	}
}

// A hard link opened signed out ends on its screen after the sign-on, at the address as it was sent.
export async function afterSignOn<P extends RoutedPage>(page: P, routes: RoutingCase<P>): Promise<void> {
	valid(routes);
	const session = signs(routes, "a sign-on from a hard link");
	for (const screen of routes.deep) {
		await session.signOut(page);
		await page.goto(routes.base + screen);
		await session.signOn(page);
		at(page, routes.base + screen, `a sign-on from "${screen}"`);
		await drawn(page, routes, screen, "a sign-on");
	}
}

// A return to `signed-on` with a code and state the shell never made asks for no token and ends at
// the base, drawing nothing from the query.
export async function forgedSignOn<P extends RoutedPage>(page: P, routes: RoutingCase<P>): Promise<void> {
	valid(routes);
	const session = signs(routes, "a made-up return from Lugh");
	const before = session.tokenRequests(page);
	await page.goto(`${routes.base}signed-on?code=made-up&state=made-up`);
	await drawn(page, routes, "", "a made-up return from Lugh");
	at(page, routes.base, "a made-up return from Lugh");
	if (session.tokenRequests(page) !== before) throw new RoutingError("a made-up return from Lugh asked for a token");
}

function signs<P extends RoutedPage>(routes: RoutingCase<P>, check: string): Session<P> {
	if (routes.session === "none") throw new RoutingError(`${check} needs a sign-on, and the case says there is none`);
	return routes.session;
}

// Every check, in turn; the sign-on checks only where there is a sign-on.
export async function checkRouting<P extends RoutedPage>(page: P, routes: RoutingCase<P>): Promise<void> {
	valid(routes);
	const checks = [hardLink, refresh, trailingSlash, inAppLink, unknownScreen];
	if (routes.session !== "none") checks.push(afterSignOn, forgedSignOn);
	for (const check of checks) await check(page, routes);
}

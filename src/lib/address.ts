//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// Addresses worked out from where something is, never assumed at the root of the host (the
// maintainer, 2026-12-25: an admin is served at the root of its own host name, and no code assumes
// that). Every address made here stays on the origin it was made from: a name that is absolute,
// protocol-relative or root-relative is refused, and so is one that resolves anywhere else.

import { MANIFEST_PATH } from "../contract";

export class AddressError extends Error {}

// Relative to something, and nothing else: no scheme, no host, no leading "/" or "\".
function relative(name: string): string {
	if (/^[a-z][a-z0-9+.-]*:/i.test(name) || /^[/\\]/.test(name)) throw new AddressError(`"${name}" is not a relative address`);
	return name;
}

function within(name: string, base: URL): URL {
	const url = new URL(relative(name), base);
	if (url.origin !== base.origin) throw new AddressError(`"${name}" leaves ${base.origin}`);
	return url;
}

// `name` beside the module at `moduleUrl` (its import.meta.url): a stylesheet, a font, a worker.
export function besideModule(name: string, moduleUrl: string): string {
	return within(name, new URL(moduleUrl)).href;
}

// The path a directory is at, with no trailing slash: "" at the root. For a router's basename, from
// the module's own address: `pathOf(besideModule("../", import.meta.url))` for a module in assets/.
export function pathOf(url: string): string {
	return new URL(".", url).pathname.replace(/\/$/, "");
}

// A service's base, from the address its manifest was read at: the address less the well-known path,
// ending in "/". A manifest read anywhere else is refused.
export function manifestBase(manifestUrl: string): URL {
	const url = new URL(manifestUrl);
	if (!url.pathname.endsWith(MANIFEST_PATH)) throw new AddressError(`"${manifestUrl}" is not a manifest's address`);
	return new URL(url.pathname.slice(0, -MANIFEST_PATH.length) + "/", url.origin);
}

// One of the manifest's entries ("entry", "password"), written relative to the service's base. The
// older form, a path from the root of the service's origin ("/admin/plugin.js"), is still taken.
export function fromManifest(name: string, manifestUrl: string): string {
	const base = manifestBase(manifestUrl);
	if (/^\/(?![/\\])/.test(name)) return within(`.${name}`, new URL("/", base)).href;
	return within(name, base).href;
}

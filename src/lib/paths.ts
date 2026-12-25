//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// Real paths under a base the server writes into the page (the maintainer, 2026-12-25: "real paths,
// path base injection ... refreshes work properly, hard linking works properly. No exceptions").
// The design is `tir-admin/build/designs/admin-base.md`, accepted by the coordinator. Nothing here
// knows the admin shell, so a user app that is not hosted in it uses the same helpers.

export class PathError extends Error {}
export class BaseError extends Error {}

// A segment the URL standard would treat as "." or "..", even when escaped, cannot stand in an
// address; an empty one would merge with its neighbour. "..." is an ordinary name.
function segment(value: string): string {
	if (value === "" || value === "." || value === "..") throw new PathError(`"${value}" cannot be a segment of a path`);
	return encodeURIComponent(value);
}

// A path for the router or the API client, from its segments, each encoded on its own so a value
// holding "/", "?" or "#" stays one segment: pathFrom("zones", "0/25.2.0.192.in-addr.arpa.") is
// "/zones/0%2F25.2.0.192.in-addr.arpa.". The router's basename or the API's base goes in front.
export function pathFrom(...segments: string[]): string {
	return `/${segments.map(segment).join("/")}`;
}

const BASE = /^\/(?:[A-Za-z0-9._~-]+\/)*$/;

// The base the server filled into `<meta name="tir-admin-base">`, checked against the address the
// page was opened at. One that is missing, left unfilled, malformed, holds a dot segment, or is not
// where the page is, is refused: the page cannot know its own screens without it.
export function readBase(meta: string | null, pathname: string): string {
	if (meta === null) throw new BaseError("the page names no base");
	if (!BASE.test(meta) || meta.split("/").some(part => part === "." || part === "..")) throw new BaseError(`the page's base "${meta}" is not a base`);
	if (!pathname.startsWith(meta)) throw new BaseError(`the page's base "${meta}" is not where it was opened`);
	return meta;
}

// The base as `PluginHost.basePath` and a router's basename take it: no trailing slash, and empty
// at the root.
export function basePathOf(base: string): string {
	return base.slice(0, -1);
}

//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// Addresses worked out from where something is, never from a fixed path (the maintainer,
// 2026-12-25: real paths, the base injected by the shell, nothing names "/"). Every address made
// here stays on the origin it was made from: a name that is absolute, protocol-relative or
// root-relative is refused, and so is one that resolves anywhere else.

export class AddressError extends Error {}

// Relative to something, and nothing else: no scheme, no host, no leading "/" or "\".
function relative(name: string): string {
	if (/^[a-z][a-z0-9+.-]*:/i.test(name) || /^[/\\]/.test(name)) throw new AddressError(`"${name}" is not a relative address`);
	return name;
}

// `name` beside the module at `moduleUrl` (its import.meta.url): a stylesheet, a font, a worker. The
// module was loaded from the base the shell was given, so this is built on that base.
export function besideModule(name: string, moduleUrl: string): string {
	const base = new URL(moduleUrl);
	const url = new URL(relative(name), base);
	if (url.origin !== base.origin) throw new AddressError(`"${name}" leaves ${base.origin}`);
	return url.href;
}

//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// An RFC 3339 time as the person's own clock shows it; empty for none, and the text itself for
// what is not a time.
export function when(time: string | null | undefined): string {
	if (!time) return "";
	const parsed = new Date(time);
	return Number.isNaN(parsed.getTime()) ? time : parsed.toLocaleString();
}

const UNITS: [string, number][] = [
	["d", 86400000],
	["h", 3600000],
	["m", 60000],
	["s", 1000],
];

// A length of time by its two largest units, "3 d 4 h" or "4 m 12 s"; under a second is "0 s".
export function duration(milliseconds: number): string {
	const first = UNITS.findIndex(([, size]) => milliseconds >= size);
	const largest = UNITS[first];
	if (!largest) return "0 s";
	const [unit, size] = largest;
	const out = `${Math.floor(milliseconds / size)} ${unit}`;
	const rest = UNITS[first + 1];
	const part = rest ? Math.floor((milliseconds % size) / rest[1]) : 0;
	return part && rest ? `${out} ${part} ${rest[0]}` : out;
}

// A clock's offset, signed: "+3 ms", "-3 ms", "0 ms".
export function offset(milliseconds: number): string {
	return milliseconds > 0 ? `+${milliseconds} ms` : `${milliseconds} ms`;
}

// A Unix time in milliseconds as the person's own clock shows it.
export function whenMs(unixMs: number): string {
	return new Date(unixMs).toLocaleString();
}

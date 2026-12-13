//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// What a 401 asks for, read from its WWW-Authenticate header: a list of challenges, each a scheme
// and its parameters, with commas both between challenges and between parameters (RFC 9110, 11.6.1).

const TOKEN = "[!#$%&'*+.^_`|~\\w-]+";
// A name and its value, quoted or not, up to the comma after it.
const PARAMETER = new RegExp(`[\\s,]*(${TOKEN})[ \\t]*=[ \\t]*(?:"((?:[^"\\\\]|\\\\.)*)"|(${TOKEN}))[ \\t]*(?=,|$)`, "y");
// A scheme, with the bare credentials some have in place of parameters.
const SCHEME = new RegExp(`[\\s,]*${TOKEN}(?:[ \\t]+[\\w.~+/-]+=*[ \\t]*(?=,|$)|[ \\t]+|(?=,|$))`, "y");
const END = /[\s,]*$/y;

// What a step-up challenge (RFC 9470) asks for: `acr`, the levels of assurance, as the service sent
// them (one, or several separated by spaces), and `maxAge`, the oldest a sign-on may be, in seconds.
// Either may be absent, not both.
export type StepUp = { acr?: string; maxAge?: number };

// The step-up a 401's WWW-Authenticate header asks for. Undefined for any other 401, and for a header
// that cannot be read to its end: it is then a plain one. An age that is not a whole number of seconds
// is left out.
export function stepUp(header: string | null): StepUp | undefined {
	if (header === null) return undefined;
	const challenges: Map<string, string>[] = [];
	let at = 0;
	const next = (pattern: RegExp) => {
		pattern.lastIndex = at;
		const match = pattern.exec(header);
		if (match) at = pattern.lastIndex;
		return match;
	};
	while (!next(END)) {
		const parameter = next(PARAMETER);
		if (parameter) {
			const [, name = "", quoted, bare] = parameter;
			const challenge = challenges.at(-1);
			if (!challenge) return undefined;
			challenge.set(name.toLowerCase(), quoted?.replace(/\\(.)/g, "$1") ?? bare ?? "");
		} else if (next(SCHEME)) challenges.push(new Map());
		else return undefined;
	}
	const asked = challenges.find(challenge => challenge.get("error") === "insufficient_user_authentication");
	if (!asked) return undefined;
	const acr = asked.get("acr_values") || undefined;
	const age = asked.get("max_age") ?? "";
	const maxAge = /^\d+$/.test(age) ? Number(age) : undefined;
	if (acr === undefined && maxAge === undefined) return undefined;
	return { ...(acr !== undefined && { acr }), ...(maxAge !== undefined && { maxAge }) };
}

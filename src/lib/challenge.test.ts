//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { describe, expect, it } from "vitest";

import { stepUp } from "./challenge";

const PHR = "urn:lugh:acr:phr";
const asks = `error="insufficient_user_authentication", acr_values="${PHR}"`;

describe("stepUp", () => {
	it("answers the levels a step-up challenge asks for, exactly as sent", () => {
		expect(stepUp(`Bearer ${asks}`)).toEqual({ acr: PHR });
		expect(stepUp(`Bearer error="insufficient_user_authentication", acr_values="${PHR} urn:lugh:acr:mfa"`)).toEqual({ acr: `${PHR} urn:lugh:acr:mfa` });
	});

	it("answers the oldest sign-on a step-up challenge accepts, with the levels or alone", () => {
		expect(stepUp(`Bearer ${asks}, max_age=300`)).toEqual({ acr: PHR, maxAge: 300 });
		expect(stepUp('Bearer error="insufficient_user_authentication", max_age="0"')).toEqual({ maxAge: 0 });
		expect(stepUp('Bearer error="insufficient_user_authentication", max_age=5')).toEqual({ maxAge: 5 });
	});

	it("leaves out an age that is not a whole number of seconds", () => {
		for (const age of ['""', "-1", "1.5", '"five"', "1e3"]) expect(stepUp(`Bearer ${asks}, max_age=${age}`), age).toEqual({ acr: PHR });
	});

	it("reads the header however it is written", () => {
		for (const header of [
			`bearer ACR_VALUES="${PHR}" ,Error=insufficient_user_authentication`,
			`Bearer realm="a, \\"b\\" error=no", error_description="more, please", ${asks}, max_age=5`,
			`Negotiate abc/d==, Basic realm="x", Bearer ${asks}`,
			`Bearer ${asks}, Basic realm="x"`,
			`Negotiate, Bearer ${asks}`,
			`, Bearer error = "insufficient_user_authentication" , , acr_values = "${PHR}",`,
		])
			expect(stepUp(header), header).toEqual(header.includes("max_age=5") ? { acr: PHR, maxAge: 5 } : { acr: PHR });
	});

	it("answers nothing for a plain 401", () => {
		for (const header of [
			null,
			"",
			"Bearer",
			`Bearer error="invalid_token", acr_values="${PHR}"`,
			`Bearer acr_values="${PHR}"`,
			'Bearer error="insufficient_user_authentication", max_age="soon"',
			'Bearer error="insufficient_user_authentication", acr_values=""',
			// The level belongs to another challenge.
			`Bearer error="insufficient_user_authentication", Basic acr_values="${PHR}"`,
		])
			expect(stepUp(header), String(header)).toBeUndefined();
	});

	it("answers nothing for a header it cannot read to its end", () => {
		for (const header of [asks, `Bearer ${asks.slice(0, -1)}`, `Bearer ${asks} trailing`, `Bearer ${asks}, "loose"`, `Bearer ${asks}, realm=`])
			expect(stepUp(header), header).toBeUndefined();
	});
});

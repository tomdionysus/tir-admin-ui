//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { describe, expect, it } from "vitest";

import { stepUpAcr } from "./challenge";

const PHR = "urn:lugh:acr:phr";
const asks = `error="insufficient_user_authentication", acr_values="${PHR}"`;

describe("stepUpAcr", () => {
	it("answers the levels a step-up challenge asks for, exactly as sent", () => {
		expect(stepUpAcr(`Bearer ${asks}`)).toBe(PHR);
		expect(stepUpAcr(`Bearer error="insufficient_user_authentication", acr_values="${PHR} urn:lugh:acr:mfa"`)).toBe(`${PHR} urn:lugh:acr:mfa`);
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
			expect(stepUpAcr(header), header).toBe(PHR);
	});

	it("answers nothing for a plain 401", () => {
		for (const header of [
			null,
			"",
			"Bearer",
			`Bearer error="invalid_token", acr_values="${PHR}"`,
			`Bearer acr_values="${PHR}"`,
			'Bearer error="insufficient_user_authentication", max_age="5"',
			'Bearer error="insufficient_user_authentication", acr_values=""',
			// The level belongs to another challenge.
			`Bearer error="insufficient_user_authentication", Basic acr_values="${PHR}"`,
		])
			expect(stepUpAcr(header), String(header)).toBeUndefined();
	});

	it("answers nothing for a header it cannot read to its end", () => {
		for (const header of [asks, `Bearer ${asks.slice(0, -1)}`, `Bearer ${asks} trailing`, `Bearer ${asks}, "loose"`, `Bearer ${asks}, realm=`])
			expect(stepUpAcr(header), header).toBeUndefined();
	});
});

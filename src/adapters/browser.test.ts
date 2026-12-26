//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { describe, expect, it } from "vitest";

import { browserLocks } from "./browser";

describe("the browser's locks", () => {
	it("hold a lock until the page closes, and give up on one held past the wait", async () => {
		const name = `test ${crypto.randomUUID()}`;
		expect(await browserLocks.hold(name, 200)).toBe(true);
		const started = performance.now();
		expect(await browserLocks.hold(name, 200)).toBe(false);
		expect(performance.now() - started).toBeGreaterThanOrEqual(150);
		expect(await browserLocks.hold(`${name} other`, 200)).toBe(true);
	});
});

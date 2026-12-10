//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import type { Timer } from "../ports";

// A timer for tests: time passes only when a test steps it.
export class FakeTimer implements Timer {
	private _now = 0;
	private readonly _due = new Set<{ at: number; run: () => void }>();

	after(milliseconds: number, run: () => void) {
		const entry = { at: this._now + milliseconds, run };
		this._due.add(entry);
		return () => void this._due.delete(entry);
	}

	step(milliseconds: number) {
		this._now += milliseconds;
		for (const entry of [...this._due]) {
			if (entry.at > this._now) continue;
			this._due.delete(entry);
			entry.run();
		}
	}

	// How many waits are still to end.
	get waiting() {
		return this._due.size;
	}
}

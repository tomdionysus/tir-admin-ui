//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

/** @jsxRuntime automatic */

import type { Spread } from "../lib/api";

// How far a merged change short of its spread has reached, in words.
export function spreadText({ held, sought }: Spread): string {
	return `Held by ${held} of the ${sought} nodes it is meant for so far; the others take it when they can be reached.`;
}

// What a screen says after a change: the error, or what was done and, for a merged change short of
// its spread (`Versioned.spread`), how far it has reached.
export function Messages({ error, message, loadError, spread }: { error?: string; message?: string; loadError?: string; spread?: Spread }) {
	return (
		<>
			{loadError && <p className="form-error">{loadError}</p>}
			{error && (
				<p className="form-error" role="alert">
					{error}
				</p>
			)}
			{message && <p className="form-saved">{message}</p>}
			{spread && <p className="form-saved">{spreadText(spread)}</p>}
		</>
	);
}

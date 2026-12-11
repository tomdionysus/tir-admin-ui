//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

/** @jsxRuntime automatic */

// A secret the service gives once and cannot show again: a token, a client secret. The screen holds it
// and forgets it when the person is done; with none held, nothing is drawn.
export function SecretOnce({ label, secret, onDone }: { label: string; secret: string | undefined; onDone: () => void }) {
	if (!secret) return null;
	return (
		<div className="notice">
			<span>{label}</span>
			<span className="secret-once">{secret}</span>
			<button type="button" className="btn" onClick={onDone}>
				Done
			</button>
		</div>
	);
}

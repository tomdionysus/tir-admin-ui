//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

/** @jsxRuntime automatic */

import { useState } from "react";

import { errorOf } from "../lib/api";

// A service's sign-in: by its own name and password, by Lugh, or both, as the service offers them.
// Signing in by password is the service's own call (`onPassword`, which throws to refuse); by Lugh,
// `onLugh` sends the browser to `lughSignInUrl`'s answer; it comes back to finishLughSignIn.
export function SignIn({
	service,
	onPassword,
	onLugh,
}: {
	service: string;
	onPassword?: (name: string, password: string) => Promise<void>;
	onLugh?: () => Promise<void>;
}) {
	const [name, setName] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState("");
	const [busy, setBusy] = useState(false);

	const signIn = async (event: React.FormEvent) => {
		event.preventDefault();
		if (!onPassword) return;
		setBusy(true);
		setError("");
		try {
			await onPassword(name, password);
		} catch (e) {
			setError(errorOf(e));
			setPassword("");
		} finally {
			setBusy(false);
		}
	};

	const byLugh = async () => {
		if (!onLugh) return;
		setError("");
		try {
			await onLugh();
		} catch (e) {
			setError(errorOf(e));
		}
	};

	return (
		<main className="sign-in">
			<section className="panel">
				<h2>Sign in to {service}</h2>
				{error && (
					<p className="form-error" role="alert">
						{error}
					</p>
				)}
				{onPassword && (
					<form onSubmit={signIn} className="form-grid">
						<label className="field wide">
							<span>Name</span>
							<input name="name" autoComplete="username" autoCapitalize="none" spellCheck={false} required value={name} onChange={e => setName(e.target.value)} />
						</label>
						<label className="field wide">
							<span>Password</span>
							<input name="password" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} />
						</label>
						<div className="form-actions">
							<button type="submit" className="btn primary" disabled={busy}>
								Sign in
							</button>
						</div>
					</form>
				)}
				{onLugh && (
					<div className="form-actions">
						<button type="button" className={onPassword ? "btn" : "btn primary"} onClick={byLugh}>
							Sign in with Lugh
						</button>
					</div>
				)}
			</section>
		</main>
	);
}

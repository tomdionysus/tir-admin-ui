//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import type { Clock } from "../ports";
import type { Issuer, Tokens } from "./session";

// Lugh's token and revocation endpoints, as a public client with PKCE and no secret (the console's
// `src/signon/lughSignOn.ts` is the reference). Lugh rotates a refresh token on every use, and spends
// it before it looks at a scope asked for, so a refresh never asks for one.
export class LughIssuer implements Issuer {
	private readonly _request: typeof fetch;
	private readonly _clock: Clock;
	private readonly _issuer: string;
	private readonly _clientId: string;

	constructor(request: typeof fetch, clock: Clock, issuer: string, clientId: string) {
		this._request = request;
		this._clock = clock;
		this._issuer = issuer;
		this._clientId = clientId;
	}

	// The first exchange, with what `finishLughSignIn` answered.
	exchange(code: { code: string; codeVerifier: string; redirectUri: string }): Promise<Tokens> {
		return this._token({ grant_type: "authorization_code", code: code.code, code_verifier: code.codeVerifier, redirect_uri: code.redirectUri });
	}

	refresh(token: string): Promise<Tokens> {
		return this._token({ grant_type: "refresh_token", refresh_token: token });
	}

	// RFC 7009: Lugh answers 200 whatever the token was, and a refresh token ends its whole family.
	async revoke(token: string): Promise<void> {
		const answer = await this._post("revoke", { token });
		if (!answer.ok) throw new Error(`Lugh did not revoke: ${answer.status}`);
	}

	private async _token(form: Record<string, string>): Promise<Tokens> {
		const answer = await this._post("token", form);
		const body = (await answer.json().catch(() => ({}))) as Record<string, unknown>;
		if (answer.status !== 200) throw new Error(`Lugh gave no token: ${String(body["error"] ?? answer.status)}`);
		const { access_token: access, expires_in: lifetime, refresh_token: refresh, id_token: idToken } = body;
		if (typeof access !== "string" || typeof lifetime !== "number") throw new Error("Lugh's answer has no access token or lifetime");
		const tokens: Tokens = { access, expiresAt: this._clock.now() + lifetime * 1000 };
		if (typeof refresh === "string") tokens.refresh = refresh;
		if (typeof idToken === "string") tokens.idToken = idToken;
		return tokens;
	}

	private _post(endpoint: string, form: Record<string, string>): Promise<Response> {
		return this._request(`${this._issuer}/oauth2/${endpoint}`, {
			method: "POST",
			headers: { "Content-Type": "application/x-www-form-urlencoded" },
			body: new URLSearchParams({ ...form, client_id: this._clientId }).toString(),
		});
	}
}

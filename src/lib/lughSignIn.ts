//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import type { Entropy } from "../ports";

// Signing in by Lugh, the stack's directory: OpenID Connect's authorization code flow with PKCE
// (RFC 7636, S256). The browser goes to Lugh with a challenge and a state, and comes back with a
// code; the service's own back end exchanges the code and the verifier for tokens and gives the
// browser its session, so no token is ever held in the browser (the shape Lugh's dashboard has).

export type LughSignInConfig = {
	// Lugh's authorization endpoint, from its discovery document (/.well-known/openid-configuration).
	authorizationEndpoint: string;
	clientId: string;
	// Where Lugh sends the browser back: the service's page that calls finishLughSignIn().
	redirectUri: string;
	scope?: string;
};

// What the service's back end exchanges for its session.
export type LughCode = { code: string; codeVerifier: string; redirectUri: string };

const KEY = "lugh-sign-in";

function base64url(bytes: Uint8Array): string {
	let text = "";
	for (const byte of bytes) text += String.fromCharCode(byte);
	return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// The S256 challenge of a verifier.
export async function challengeOf(verifier: string, entropy: Entropy): Promise<string> {
	return base64url(await entropy.sha256(verifier));
}

// Where the browser goes to sign in by Lugh; the verifier and state are kept in `storage` for the
// way back. 32 random bytes of verifier, 16 of state.
export async function lughSignInUrl(config: LughSignInConfig, storage: Storage, entropy: Entropy): Promise<string> {
	const verifier = base64url(entropy.bytes(32));
	const state = base64url(entropy.bytes(16));
	storage.setItem(KEY, JSON.stringify({ verifier, state, redirectUri: config.redirectUri }));
	const url = new URL(config.authorizationEndpoint);
	url.searchParams.set("response_type", "code");
	url.searchParams.set("client_id", config.clientId);
	url.searchParams.set("redirect_uri", config.redirectUri);
	url.searchParams.set("scope", config.scope ?? "openid");
	url.searchParams.set("state", state);
	url.searchParams.set("code_challenge", await challengeOf(verifier, entropy));
	url.searchParams.set("code_challenge_method", "S256");
	return url.toString();
}

// The way back from Lugh (the redirect page's query): the code and the verifier for the service's back
// end, or why not. The state must be the one sent, and is good once.
export function finishLughSignIn(search: string, storage: Storage): LughCode | { error: string } {
	const answer = new URLSearchParams(search);
	const kept = storage.getItem(KEY);
	storage.removeItem(KEY);
	if (answer.get("error")) return { error: `Lugh refused the sign-in: ${answer.get("error_description") || answer.get("error")}` };
	if (!kept) return { error: "no sign-in by Lugh was started here" };
	const { verifier, state, redirectUri } = JSON.parse(kept) as { verifier: string; state: string; redirectUri: string };
	if (answer.get("state") !== state) return { error: "the sign-in came back with another state" };
	const code = answer.get("code");
	if (!code) return { error: "the sign-in came back without a code" };
	return { code, codeVerifier: verifier, redirectUri };
}

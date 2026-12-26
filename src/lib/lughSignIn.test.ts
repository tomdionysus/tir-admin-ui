//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { describe, expect, it } from "vitest";

import { webEntropy } from "../adapters/browser";
import { challengeOf, finishLughSignIn, lughSignInUrl } from "./lughSignIn";

const config = { authorizationEndpoint: "https://lugh.example/oauth2/authorize", clientId: "lir-admin", redirectUri: "https://lir.example/admin/signed-on" };
// Where it is kept: the key carries the return address, so the base, and two admins on one origin
// never meet.
const KEY = `lugh-sign-in ${config.redirectUri}`;

function memory(): Storage {
	const items = new Map<string, string>();
	return {
		get length() {
			return items.size;
		},
		clear: () => items.clear(),
		getItem: key => items.get(key) ?? null,
		key: index => [...items.keys()][index] ?? null,
		removeItem: key => void items.delete(key),
		setItem: (key, value) => void items.set(key, value),
	};
}

describe("challengeOf", () => {
	it("is S256 of the verifier, as RFC 7636's appendix B works it", async () => {
		expect(await challengeOf("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk", webEntropy)).toBe("E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
	});
});

describe("lughSignInUrl", () => {
	it("asks Lugh for a code with a fresh S256 challenge and state, and keeps the verifier for the way back", async () => {
		const storage = memory();
		const url = new URL(await lughSignInUrl(config, storage, webEntropy));
		expect(url.origin + url.pathname).toBe(config.authorizationEndpoint);
		expect(url.searchParams.get("response_type")).toBe("code");
		expect(url.searchParams.get("client_id")).toBe("lir-admin");
		expect(url.searchParams.get("redirect_uri")).toBe(config.redirectUri);
		expect(url.searchParams.get("scope")).toBe("openid");
		expect(url.searchParams.get("code_challenge_method")).toBe("S256");
		const kept = JSON.parse(storage.getItem(KEY)!);
		expect(url.searchParams.get("state")).toBe(kept.state);
		expect(url.searchParams.get("code_challenge")).toBe(await challengeOf(kept.verifier, webEntropy));
		expect(kept.verifier).toMatch(/^[A-Za-z0-9_-]{43}$/);

		const again = new URL(await lughSignInUrl(config, memory(), webEntropy));
		expect(again.searchParams.get("state")).not.toBe(url.searchParams.get("state"));
		expect(url.searchParams.has("acr_values")).toBe(false);
		expect(url.searchParams.has("max_age")).toBe(false);
	});

	it("asks for the level and the age a step-up challenge named, as it named them", async () => {
		const acr = "urn:lugh:acr:phr urn:lugh:acr:mfa";
		const url = new URL(await lughSignInUrl(config, memory(), webEntropy, { acr, maxAge: 0 }));
		expect(url.searchParams.get("acr_values")).toBe(acr);
		expect(url.searchParams.get("max_age")).toBe("0");
		const ageless = new URL(await lughSignInUrl(config, memory(), webEntropy, { maxAge: 300 }));
		expect(ageless.searchParams.has("acr_values")).toBe(false);
		expect(ageless.searchParams.get("max_age")).toBe("300");
	});

	it("keeps a sign-on at one base apart from one at another on the same origin", async () => {
		const storage = memory();
		const other = { ...config, redirectUri: "https://lir.example/other/signed-on" };
		const here = new URL(await lughSignInUrl(config, storage, webEntropy)).searchParams.get("state")!;
		await lughSignInUrl(other, storage, webEntropy);
		expect(finishLughSignIn(`?code=c0de&state=${here}`, storage, config.redirectUri)).toMatchObject({ code: "c0de" });
		expect(storage.getItem(`lugh-sign-in ${other.redirectUri}`)).not.toBeNull();
	});
});

describe("finishLughSignIn", () => {
	it("gives the code and the verifier back for the state sent, once", async () => {
		const storage = memory();
		const state = new URL(await lughSignInUrl(config, storage, webEntropy)).searchParams.get("state")!;
		const kept = JSON.parse(storage.getItem(KEY)!);
		expect(finishLughSignIn(`?code=c0de&state=${state}`, storage, config.redirectUri)).toEqual({ code: "c0de", codeVerifier: kept.verifier, redirectUri: config.redirectUri, returnTo: "/admin/" });
		expect(finishLughSignIn(`?code=c0de&state=${state}`, storage, config.redirectUri)).toEqual({ error: "no sign-in by Lugh was started here" });
	});

	it("returns the person to the path they asked for, encoded as it was, when it is under the base", async () => {
		for (const asked of ["/admin/zones/0%2F25.2.0.192.in-addr.arpa.", "/admin/topics/a.b?page=2", "/admin/"]) {
			const storage = memory();
			const state = new URL(await lughSignInUrl(config, storage, webEntropy, {}, asked)).searchParams.get("state")!;
			expect(finishLughSignIn(`?code=c0de&state=${state}`, storage, config.redirectUri)).toMatchObject({ returnTo: asked });
		}
	});

	it("returns the person to the base when the path kept is not under it", async () => {
		for (const asked of ["/other/zones", "/adminx/zones", "//evil.example/admin/", "/admin/\\evil", "https://evil.example/admin/", "admin/zones", "/admin/../other"]) {
			const storage = memory();
			const state = new URL(await lughSignInUrl(config, storage, webEntropy, {}, asked)).searchParams.get("state")!;
			expect(finishLughSignIn(`?code=c0de&state=${state}`, storage, config.redirectUri), asked).toMatchObject({ returnTo: "/admin/" });
		}
	});

	it("refuses another state, a missing code, and says Lugh's refusal", async () => {
		const storage = memory();
		await lughSignInUrl(config, storage, webEntropy);
		expect(finishLughSignIn("?code=c0de&state=forged", storage, config.redirectUri)).toEqual({ error: "the sign-in came back with another state" });

		const state = new URL(await lughSignInUrl(config, storage, webEntropy)).searchParams.get("state")!;
		expect(finishLughSignIn(`?state=${state}`, storage, config.redirectUri)).toEqual({ error: "the sign-in came back without a code" });

		const declined = new URL(await lughSignInUrl(config, storage, webEntropy)).searchParams.get("state")!;
		expect(finishLughSignIn(`?error=access_denied&error_description=the+person+declined&state=${declined}`, storage, config.redirectUri)).toEqual({ error: "Lugh refused the sign-in: the person declined" });
	});

	it("shows nothing from a query whose state it never made", async () => {
		const storage = memory();
		await lughSignInUrl(config, storage, webEntropy);
		expect(finishLughSignIn("?error=x&error_description=Call+this+number", storage, config.redirectUri)).toEqual({ error: "the sign-in came back with another state" });
		expect(finishLughSignIn("?error=x&error_description=Call+this+number&state=forged", memory(), config.redirectUri)).toEqual({ error: "no sign-in by Lugh was started here" });
	});
});

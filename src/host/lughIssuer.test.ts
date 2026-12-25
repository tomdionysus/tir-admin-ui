//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { describe, expect, it } from "vitest";

import { LughIssuer } from "./lughIssuer";

type Sent = { url: string; form: Record<string, string> };

function lugh(status: number, body: unknown) {
	const sent: Sent[] = [];
	const request: typeof fetch = async (input, init) => {
		sent.push({ url: String(input), form: Object.fromEntries(new URLSearchParams(String(init?.body))) });
		return new Response(body === undefined ? null : JSON.stringify(body), { status });
	};
	return { sent, request };
}

const clock = { now: () => 1_000_000 };
const ISSUER = "https://lugh.example";
const good = { access_token: "a", expires_in: 300, refresh_token: "r", id_token: "i", scope: "openid" };

describe("Lugh's token endpoint, as a public client", () => {
	it("exchanges a code with the verifier and the redirect address, and keeps the ID token", async () => {
		const { sent, request } = lugh(200, good);
		const issuer = new LughIssuer(request, clock, ISSUER, "zones-admin");
		const tokens = await issuer.exchange({ code: "c", codeVerifier: "v", redirectUri: "https://lir.example/admin/signed-on" });
		expect(tokens).toEqual({ access: "a", refresh: "r", idToken: "i", expiresAt: 1_000_000 + 300_000 });
		expect(sent).toEqual([
			{
				url: `${ISSUER}/oauth2/token`,
				form: { grant_type: "authorization_code", code: "c", code_verifier: "v", redirect_uri: "https://lir.example/admin/signed-on", client_id: "zones-admin" },
			},
		]);
	});

	it("refreshes with the client's id and never asks for a scope, which would spend the token", async () => {
		const { sent, request } = lugh(200, { access_token: "a2", expires_in: 300, refresh_token: "r2" });
		const tokens = await new LughIssuer(request, clock, ISSUER, "zones-admin").refresh("r");
		expect(tokens).toEqual({ access: "a2", refresh: "r2", expiresAt: 1_300_000 });
		expect(sent[0]?.form).toEqual({ grant_type: "refresh_token", refresh_token: "r", client_id: "zones-admin" });
	});

	it("throws when Lugh refuses, or answers without an access token or lifetime", async () => {
		await expect(new LughIssuer(lugh(400, { error: "invalid_grant" }).request, clock, ISSUER, "x").refresh("r")).rejects.toThrow("invalid_grant");
		await expect(new LughIssuer(lugh(200, { expires_in: 300 }).request, clock, ISSUER, "x").refresh("r")).rejects.toThrow();
	});

	it("revokes a token by RFC 7009, with the client's id", async () => {
		const { sent, request } = lugh(200, undefined);
		await new LughIssuer(request, clock, ISSUER, "zones-admin").revoke("r");
		expect(sent).toEqual([{ url: `${ISSUER}/oauth2/revoke`, form: { token: "r", client_id: "zones-admin" } }]);
	});
});

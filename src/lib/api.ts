//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The one way an admin UI talks to its service. Same origin by default: the service serves the UI,
// and under `vite dev` Vite forwards the service's paths to it, so a session cookie is simply sent
// and no token is held here. `base` puts every path under a prefix (Louhi's /admin, say). A change
// carries the session's CSRF token once the service has given it (setCsrf); a change to something
// versioned carries the ETag it was read with, as its guard.
//
// Given `bearer`, as a plugin in the console is, it signs each request with the token that answers
// instead: the service is then on another origin, and neither a cookie nor a CSRF token is sent.
//
// A request not answered in full within `deadline` milliseconds is given up, as an ApiError of status
// 0 and code "timeout". The service may still have made the change it asked for.

import type { Timer } from "../ports";
import { stepUp } from "./challenge";

// How far a merged change has reached when it is short of its spread (tir-admin's docs/admin-api.md,
// "Changes"): the nodes that hold it so far, of those it is meant for. It is a success; the others
// take it when they can be reached.
export type Spread = { held: number; sought: number };

// An answer's value and tag, and its spread when the change has not reached it yet.
export type Versioned<T> = { value: T; etag: string; spread?: Spread };

const count = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0;

// The spread from the body's top-level "spread", else from `Tir-Spread: held=<n>, sought=<m>`;
// undefined when neither holds two whole numbers.
function spreadOf(header: string | null, body: unknown): Spread | undefined {
	const given: unknown = typeof body === "object" && body !== null ? (body as { spread?: unknown }).spread : undefined;
	if (typeof given === "object" && given !== null) {
		const { held, sought } = given as { held?: unknown; sought?: unknown };
		return count(held) && count(sought) ? { held, sought } : undefined;
	}
	if (header === null) return undefined;
	const figures = new Map(
		header.split(",").map(part => {
			const [name = "", value = ""] = part.split("=").map(s => s.trim());
			return [name, /^\d+$/.test(value) ? Number(value) : NaN] as const;
		}),
	);
	const held = figures.get("held");
	const sought = figures.get("sought");
	return count(held) && count(sought) ? { held, sought } : undefined;
}

// A body holding the spread and nothing else answers no value: the change had no resource to give.
const spreadAlone = (body: unknown) => typeof body === "object" && body !== null && !Array.isArray(body) && Object.keys(body).length === 1 && "spread" in body;

// A change's guard (tir-admin's docs/admin-api.md, "Changes"), chosen per route by the service's
// client, which knows where each object is kept:
// - text, sent as `If-Match`: a tag for an object decided by a majority, or "*" for either kind;
// - `{ held: tag }`, sent as `If-Held` and never with `If-Match`: an object kept in merged data. It
//   promises only that the answering node held what the person saw.
// A merged object's change may also go with no guard.
export type Guard = string | { held: string };

// What `<service>.not_held` means, when the service gives no words of its own. The node may hold an
// older version as well as a newer one: one read from one node, changing through another.
export const NOT_HELD = "This node holds a different version from the one you were looking at. Reload and try again.";

// The figures behind a refusal (tir-admin's docs/admin-api.md, "Errors"), for a person to judge by:
// `reachable`, `needed` and `members` with no_majority, `held`, `needed` and `members` with
// short_of_majority. Every field is optional, and one not known here is kept.
export type Evidence = Record<string, unknown>;

// The 5xx codes that say a change was not made (the maintainer's ruling of 2026-12-26).
const NOT_MADE = new Set(["busy", "unavailable"]);

export class ApiError extends Error {
	status: number;
	code: string;
	evidence: Evidence | undefined;
	// With rate_limited: when to try again, in milliseconds, from `retry_after_ms` beside the code (a
	// plugin cannot read the Retry-After header, which CORS does not expose).
	retryAfterMs: number | undefined;

	constructor(status: number, code: string, message: string, evidence?: Evidence, retryAfterMs?: number) {
		super(message);
		this.status = status;
		this.code = code;
		this.evidence = evidence;
		this.retryAfterMs = retryAfterMs;
	}

	// Whether the change asked for was made: "no" after any refusal (4xx, no_majority included) and
	// after 5xx busy or unavailable; "maybe" after anything else (another 5xx, a code not known here,
	// a 2xx that is not JSON, the client giving up), when the screen reads before letting anyone try
	// again.
	get made(): "no" | "maybe" {
		if (this.status >= 400 && this.status < 500) return "no";
		return this.status >= 500 && NOT_MADE.has(this.code) ? "no" : "maybe";
	}
}

// Whether a change that threw `error` was made: a refusal's own word, and "maybe" for anything else
// (a lost connection, broken JSON, an abort), since then nobody knows.
export function madeOf(error: unknown): "no" | "maybe" {
	return error instanceof ApiError ? error.made : "maybe";
}

function evidenceOf(value: unknown): Evidence | undefined {
	return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Evidence) : undefined;
}

export function errorOf(error: unknown): string {
	if (error instanceof Error) return error.message;
	return String(error);
}

const json = (body: unknown) => (body === undefined ? null : JSON.stringify(body));

export class ApiClient {
	// Told when the service answers 401: the session has ended, wherever that was noticed, or, when
	// `acr` or `maxAge` is given, the service asks for a sign-on at that level or no older than that
	// many seconds (RFC 9470).
	onUnauthorised: (acr?: string, maxAge?: number) => void = () => {};
	// Told when the service answers 403, with its error code: a step-up the UI may offer.
	onForbidden: (code: string) => void = () => {};

	protected readonly base: string;

	private readonly _fetch: typeof fetch;
	private readonly _timer: Timer;
	private readonly _bearer: (() => Promise<string>) | undefined;
	private readonly _deadline: number;
	private _csrf: string | undefined;
	private readonly _spreadWatchers = new Set<(spread: Spread) => void>();

	constructor(request: typeof fetch, timer: Timer, base: string = "", bearer?: () => Promise<string>, deadline: number = 30000) {
		this._fetch = request;
		this._timer = timer;
		this.base = base;
		this._bearer = bearer;
		this._deadline = deadline;
	}

	// Tells `watcher` of every merged change that answers short of its spread, whichever call made it
	// (`change` keeps only the value), until the answer is called. `AdminShell` watches, so a person
	// learns of it on every plugin, hosted and standalone.
	watchSpread(watcher: (spread: Spread) => void): () => void {
		this._spreadWatchers.add(watcher);
		return () => {
			this._spreadWatchers.delete(watcher);
		};
	}

	// The session's CSRF token, as the service gave it; undefined when it has ended.
	setCsrf(token: string | undefined) {
		this._csrf = token;
	}

	protected hasCsrf() {
		return this._csrf !== undefined;
	}

	// Called before a change when no CSRF token is held: a subclass reads the session (which sets it).
	protected async ensureCsrf(): Promise<void> {}

	// A read of a path's JSON, as the shared screens make it of any service; ended when `signal` is,
	// once its asker no longer wants it.
	async read<T = unknown>(path: string, signal?: AbortSignal): Promise<T> {
		return (await this.send<T>("GET", path, undefined, undefined, signal)).value;
	}

	// A change: a CSRF token first, then the request; the answer's value. `changeId`, a creation's
	// `Change-Id` (`useChangeId` holds one), goes again on every retry of the same action.
	protected async change<T = void>(method: string, path: string, body?: unknown, guard?: Guard, changeId?: string): Promise<T> {
		return (await this.changeVersioned<T>(method, path, body, guard, changeId)).value;
	}

	// A change as `change` makes it, answering the tag and, for a merged change short of its spread,
	// how far it has reached, beside the value.
	protected async changeVersioned<T = void>(method: string, path: string, body?: unknown, guard?: Guard, changeId?: string): Promise<Versioned<T>> {
		if (!this._bearer && !this.hasCsrf()) await this.ensureCsrf();
		return this.send<T>(method, path, body, guard, undefined, changeId);
	}

	// One request: JSON both ways, the service's error shape ({ error: { code, message } }) as an
	// ApiError, any 2xx with no body as no value. `signal` ends it early, for an asker that no longer wants it.
	protected async send<T>(method: string, path: string, body?: unknown, guard?: Guard, signal?: AbortSignal, changeId?: string): Promise<Versioned<T>> {
		const stop = new AbortController();
		const unwanted = () => stop.abort(signal?.reason);
		if (signal?.aborted) unwanted();
		signal?.addEventListener("abort", unwanted);
		let cancel = () => {};
		// The wait for a token cannot itself be stopped, so the request is raced against this.
		const late = new Promise<never>((_, reject) => {
			cancel = this._timer.after(this._deadline, () => {
				reject(new ApiError(0, "timeout", `${this.base + path} did not answer within ${this._deadline / 1000} s`));
				stop.abort();
			});
		});
		try {
			return await Promise.race([this._exchange<T>(stop.signal, method, path, body, guard, changeId), late]);
		} finally {
			cancel();
			signal?.removeEventListener("abort", unwanted);
		}
	}

	private async _exchange<T>(signal: AbortSignal, method: string, path: string, body?: unknown, guard?: Guard, changeId?: string): Promise<Versioned<T>> {
		const headers: Record<string, string> = { Accept: "application/json" };
		if (body !== undefined) headers["Content-Type"] = "application/json";
		if (this._bearer) headers["Authorization"] = `Bearer ${await this._bearer()}`;
		else if (method !== "GET" && method !== "HEAD" && this._csrf) headers["X-CSRF-Token"] = this._csrf;
		if (typeof guard === "string") headers["If-Match"] = guard;
		else if (guard !== undefined) headers["If-Held"] = guard.held;
		if (changeId !== undefined) headers["Change-Id"] = changeId;
		const url = this.base + path;
		const response = await this._fetch(url, { method, credentials: this._bearer ? "omit" : "same-origin", headers, body: json(body), signal });
		const version = response.headers.get("etag") ?? "";
		const answer = (parsed: unknown): Versioned<T> => {
			const spread = spreadOf(response.headers.get("tir-spread"), parsed);
			const value = (spreadAlone(parsed) ? undefined : parsed) as T;
			if (!spread) return { value, etag: version };
			for (const watcher of [...this._spreadWatchers]) watcher(spread);
			return { value, etag: version, spread };
		};

		// Before the body is read: a 401 ends the session whatever comes with it.
		if (response.status === 401) {
			this._csrf = undefined;
			const asked = stepUp(response.headers.get("www-authenticate"));
			this.onUnauthorised(asked?.acr, asked?.maxAge);
		}
		// Any 2xx is success, with or without a body: a merged change short of its spread answers 200
		// with one where it would otherwise answer 204.
		if (response.status === 204) return answer(undefined);
		const type = response.headers.get("content-type") ?? "";
		if (response.ok && !type.startsWith("application/json") && (await response.text()) === "") return answer(undefined);

		// The service answers JSON on every API path; anything else is not the service.
		if (!type.startsWith("application/json")) throw new ApiError(response.status, "not_json", `${url} did not answer JSON`);

		const parsed = await response.json();
		if (!response.ok) {
			const code: string = parsed?.error?.code ?? "unknown";
			if (response.status === 403) this.onForbidden(code);
			const fallback = code.endsWith(".not_held") ? NOT_HELD : response.statusText;
			const wait: unknown = parsed?.error?.retry_after_ms;
			const retryAfterMs = typeof wait === "number" && Number.isFinite(wait) && wait >= 0 ? wait : undefined;
			throw new ApiError(response.status, code, parsed?.error?.message ?? fallback, evidenceOf(parsed?.error?.evidence), retryAfterMs);
		}
		return answer(parsed);
	}
}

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
// versioned carries the ETag it was read with.
//
// Given `bearer`, as a plugin in the console is, it signs each request with the token that answers
// instead: the service is then on another origin, and neither a cookie nor a CSRF token is sent.
//
// A request not answered in full within `deadline` milliseconds is given up, as an ApiError of status
// 0 and code "timeout". The service may still have made the change it asked for.

import type { Timer } from "../ports";
import { stepUp } from "./challenge";

export type Versioned<T> = { value: T; etag: string };

export class ApiError extends Error {
	status: number;
	code: string;

	constructor(status: number, code: string, message: string) {
		super(message);
		this.status = status;
		this.code = code;
	}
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

	constructor(request: typeof fetch, timer: Timer, base: string = "", bearer?: () => Promise<string>, deadline: number = 30000) {
		this._fetch = request;
		this._timer = timer;
		this.base = base;
		this._bearer = bearer;
		this._deadline = deadline;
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

	// A change: a CSRF token first, then the request; the answer's value.
	protected async change<T = void>(method: string, path: string, body?: unknown, etag?: string): Promise<T> {
		if (!this._bearer && !this.hasCsrf()) await this.ensureCsrf();
		return (await this.send<T>(method, path, body, etag)).value;
	}

	// One request: JSON both ways, the service's error shape ({ error: { code, message } }) as an
	// ApiError, 204 as no value. `signal` ends it early, for an asker that no longer wants it.
	protected async send<T>(method: string, path: string, body?: unknown, etag?: string, signal?: AbortSignal): Promise<Versioned<T>> {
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
			return await Promise.race([this._exchange<T>(stop.signal, method, path, body, etag), late]);
		} finally {
			cancel();
			signal?.removeEventListener("abort", unwanted);
		}
	}

	private async _exchange<T>(signal: AbortSignal, method: string, path: string, body?: unknown, etag?: string): Promise<Versioned<T>> {
		const headers: Record<string, string> = { Accept: "application/json" };
		if (body !== undefined) headers["Content-Type"] = "application/json";
		if (this._bearer) headers["Authorization"] = `Bearer ${await this._bearer()}`;
		else if (method !== "GET" && method !== "HEAD" && this._csrf) headers["X-CSRF-Token"] = this._csrf;
		if (etag !== undefined) headers["If-Match"] = etag;
		const url = this.base + path;
		const response = await this._fetch(url, { method, credentials: this._bearer ? "omit" : "same-origin", headers, body: json(body), signal });
		const version = response.headers.get("etag") ?? "";

		// Before the body is read: a 401 ends the session whatever comes with it.
		if (response.status === 401) {
			this._csrf = undefined;
			const asked = stepUp(response.headers.get("www-authenticate"));
			this.onUnauthorised(asked?.acr, asked?.maxAge);
		}
		if (response.status === 204) return { value: undefined as T, etag: version };

		// The service answers JSON on every API path; anything else is not the service.
		const type = response.headers.get("content-type") ?? "";
		if (!type.startsWith("application/json")) throw new ApiError(response.status, "not_json", `${url} did not answer JSON`);

		const parsed = await response.json();
		if (!response.ok) {
			const code: string = parsed?.error?.code ?? "unknown";
			if (response.status === 403) this.onForbidden(code);
			throw new ApiError(response.status, code, parsed?.error?.message ?? response.statusText);
		}
		return { value: parsed as T, etag: version };
	}
}

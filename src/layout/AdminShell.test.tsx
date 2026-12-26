//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import { spreadText } from "../components/Messages";
import { ApiContext } from "../hooks/useApi";
import { ApiClient } from "../lib/api";
import { FakeTimer } from "../lib/fakeTimer";
import { AdminShell } from "./AdminShell";

afterEach(cleanup);

const sections = [
	{ to: "/", label: "Status" },
	{ to: "/keys", label: "Keys", scope: "mimir:admin" },
];

describe("AdminShell", () => {
	it("shows the brand, the sections the person may read, who is signed in and how", () => {
		render(
			<MemoryRouter>
				<AdminShell brand="Mimir" sections={sections} scopes={[]} account={{ name: "Alice", title: "alice" }} status={{ label: "Two factors", live: false }}>
					<p>the screen</p>
				</AdminShell>
			</MemoryRouter>,
		);
		expect(screen.getByRole("heading", { name: "Mimir" })).toBeTruthy();
		expect(screen.getByText("Status")).toBeTruthy();
		expect(screen.queryByText("Keys")).toBeNull();
		expect(screen.getByTitle("alice").textContent).toBe("Alice");
		expect(screen.getByText("Two factors").className).toContain("stale");
		expect(screen.getByText("the screen")).toBeTruthy();
	});

	it("signs out by posting the service's form with its fields, or by the UI's own callback", () => {
		const { container } = render(
			<MemoryRouter>
				<AdminShell brand="Lugh" sections={sections} scopes={[]} account={{ name: "root" }} signOut={{ action: "/signout", fields: { csrf: "t0ken" } }}>
					<p />
				</AdminShell>
			</MemoryRouter>,
		);
		const form = container.querySelector("form")!;
		expect(form.getAttribute("action")).toBe("/signout");
		expect(form.getAttribute("method")).toBe("post");
		expect((form.querySelector("input[name=csrf]") as HTMLInputElement).value).toBe("t0ken");
		cleanup();

		const signedOut = vi.fn();
		render(
			<MemoryRouter>
				<AdminShell brand="Kvasir" sections={sections} scopes={[]} account={{ name: "root" }} signOut={{ onSignOut: signedOut }}>
					<p />
				</AdminShell>
			</MemoryRouter>,
		);
		fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
		expect(signedOut).toHaveBeenCalledTimes(1);
	});

	// Each plugin makes its own client, and the console never sees its answers, so the shell every
	// plugin mounts, hosted and standalone alike, says it (Tir Admin, 2026-12-26).
	it("says above every screen, hosted and standalone, how far a change short of its spread has reached, until dismissed", async () => {
		class Zones extends ApiClient {
			put = () => this.change<unknown>("PUT", "/zones/a", { ttl: 60 });
		}
		const request = (async () => new Response(JSON.stringify({ name: "a" }), { status: 200, headers: { "Content-Type": "application/json", "Tir-Spread": "held=1, sought=3" } })) as typeof fetch;
		for (const embedded of [false, true]) {
			const api = new Zones(request, new FakeTimer(), "https://zones.test", async () => "t");
			render(
				<ApiContext value={api}>
					<MemoryRouter>
						<AdminShell brand="Dannan" sections={sections} scopes={[]} account={{ name: "root" }} embedded={embedded}>
							<p>the screen</p>
						</AdminShell>
					</MemoryRouter>
				</ApiContext>,
			);
			expect(screen.queryByText(spreadText({ held: 1, sought: 3 }))).toBeNull();
			await act(() => api.put());
			expect(screen.getByRole("status").textContent).toContain(spreadText({ held: 1, sought: 3 }));
			fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
			expect(screen.queryByText(spreadText({ held: 1, sought: 3 }))).toBeNull();
			cleanup();
		}
	});
});

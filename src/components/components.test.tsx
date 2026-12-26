//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode, useState } from "react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";

import { Confirm, useConfirm } from "./Confirm";
import { Messages, spreadText } from "./Messages";
import { NavBar } from "./NavBar";

afterEach(cleanup);

describe("Confirm", () => {
	it("does the change only when confirmed, and cancels on Escape", async () => {
		const confirmed = vi.fn();
		const cancelled = vi.fn();
		render(
			<Confirm title="Remove?" action="Remove" danger onConfirm={confirmed} onCancel={cancelled}>
				<p>It goes for good.</p>
			</Confirm>,
		);
		expect(screen.getByRole("dialog", { name: "Remove?" })).toBeTruthy();
		fireEvent.click(screen.getByText("Remove"));
		expect(confirmed).toHaveBeenCalledTimes(1);
		expect(cancelled).not.toHaveBeenCalled();
		await userEvent.keyboard("{Escape}");
		await expect.poll(() => cancelled.mock.calls.length).toBe(1);
		expect(confirmed).toHaveBeenCalledTimes(1);
	});

	it("cancels on the shade, not on the dialog itself", () => {
		const cancelled = vi.fn();
		render(
			<Confirm title="Remove?" action="Remove" onConfirm={() => {}} onCancel={cancelled}>
				<p>It goes for good.</p>
			</Confirm>,
		);
		fireEvent.click(screen.getByText("It goes for good."));
		expect(cancelled).not.toHaveBeenCalled();
		fireEvent.click(document.querySelector(".dialog-backdrop")!);
		expect(cancelled).toHaveBeenCalledTimes(1);
	});
});

// A screen with a button that asks, between two links of the page behind.
function Asking({ changed }: { changed: () => void }) {
	const { ask, dialog } = useConfirm();
	const [ticks, setTicks] = useState(0);
	return (
		<>
			<a href="#before">Before</a>
			<button type="button" onClick={() => ask("Remove?", <p>It goes for good.</p>, "Remove", changed)}>
				Ask
			</button>
			<a href="#after">After</a>
			<button type="button" onClick={() => setTicks(ticks + 1)}>
				Tick {ticks}
			</button>
			{dialog}
		</>
	);
}

describe.each(["the page", "a shadow root"])("useConfirm in %s", where => {
	function mount() {
		const host = document.createElement("div");
		document.body.append(host);
		const root = where === "the page" ? document : host.attachShadow({ mode: "open" });
		const container = document.createElement("div");
		(root === document ? host : root).append(container);
		const changed = vi.fn();
		// Strict, as an application may be: its effects run twice when the dialog opens.
		render(
			<StrictMode>
				<Asking changed={changed} />
			</StrictMode>,
			{ container, baseElement: container },
		);
		const button = (name: string) => [...container.querySelectorAll("button")].find(b => b.textContent!.startsWith(name))!;
		const focused = () => root.activeElement?.textContent;
		const open = () => {
			button("Ask").focus();
			fireEvent.click(button("Ask"));
		};
		return { container, changed, button, focused, open };
	}

	afterEach(() => document.body.replaceChildren());

	it("keeps Tab out of the page behind", async () => {
		const { focused, open } = mount();
		open();
		expect(focused()).toBe("Cancel");
		const seen = new Set<string | undefined>();
		for (let press = 0; press < 8; press++) {
			await userEvent.keyboard("{Tab}");
			seen.add(focused() ?? undefined);
		}
		expect(seen).toContain("Remove");
		expect(seen).toContain("Cancel");
		for (const behind of ["Before", "Ask", "After", "Tick 0"]) expect(seen).not.toContain(behind);
	});

	it("gives the focus back to what opened it, cancelled or confirmed", async () => {
		const { container, changed, button, focused, open } = mount();
		const closed = () => expect.poll(() => container.querySelector(".dialog")).toBeNull();
		open();
		await userEvent.keyboard("{Escape}");
		await closed();
		expect(focused()).toBe("Ask");
		open();
		fireEvent.click(button("Cancel"));
		await closed();
		expect(focused()).toBe("Ask");
		expect(changed).not.toHaveBeenCalled();
		open();
		fireEvent.click(button("Remove"));
		await closed();
		expect(focused()).toBe("Ask");
		expect(changed).toHaveBeenCalledTimes(1);
	});

	it("opens a confirmation asked for again before the last one's close was told", async () => {
		const { container, button, focused, open } = mount();
		open();
		const shut = container.querySelector("dialog")!;
		const told = new Promise(resolve => shut.addEventListener("close", resolve, { once: true }));
		// Escape shuts the dialog at once and tells of it in a later task; Enter on Ask comes between.
		shut.close();
		open();
		await told;
		await new Promise(resolve => requestAnimationFrame(resolve));
		const dialog = container.querySelector("dialog");
		expect(dialog?.open).toBe(true);
		expect(focused()).toBe("Cancel");
		fireEvent.click(button("Cancel"));
		await expect.poll(() => container.querySelector(".dialog")).toBeNull();
	});

	it("leaves the focus where it is when the screen is drawn again", () => {
		const { button, focused, open } = mount();
		open();
		button("Remove").focus();
		fireEvent.click(button("Tick"));
		expect(button("Tick").textContent).toBe("Tick 1");
		expect(focused()).toBe("Remove");
	});
});

describe("NavBar", () => {
	const sections = [
		{ to: "/", label: "Status" },
		{ to: "/topics", label: "Topics", scope: "lir:read" },
		{ to: "/audit", label: "Audit", scope: "lir:audit" },
	];

	it("shows the sections without a scope, and only those others the person may read", () => {
		render(
			<MemoryRouter>
				<NavBar sections={sections} scopes={["lir:audit"]} />
			</MemoryRouter>,
		);
		expect(screen.getByText("Status")).toBeTruthy();
		expect(screen.getByText("Audit")).toBeTruthy();
		expect(screen.queryByText("Topics")).toBeNull();
	});
});

describe("Messages", () => {
	it("says the error as an alert, and what was done otherwise", () => {
		render(<Messages error="the name is taken" message="" loadError="" />);
		expect(screen.getByRole("alert").textContent).toBe("the name is taken");
		cleanup();
		render(<Messages message="Saved" />);
		expect(screen.queryByRole("alert")).toBeNull();
		expect(screen.getByText("Saved")).toBeTruthy();
	});

	it("says, beside what was done, how far a merged change has reached when it is short of its spread", () => {
		render(<Messages message="Saved" spread={{ held: 1, sought: 3 }} />);
		expect(screen.getByText("Saved")).toBeTruthy();
		expect(screen.getByText(spreadText({ held: 1, sought: 3 }))).toBeTruthy();
		expect(spreadText({ held: 1, sought: 3 })).toBe("Held by 1 of the 3 nodes it is meant for so far; the others take it when they can be reached.");
		cleanup();
		render(<Messages message="Saved" />);
		expect(screen.queryByText(/nodes it is meant for/)).toBeNull();
	});
});

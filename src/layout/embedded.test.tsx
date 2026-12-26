//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { cleanup, render } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import styles from "../styles/all.css?inline";
import { AdminShell } from "./AdminShell";

afterEach(() => {
	cleanup();
	document.body.replaceChildren();
});

const sections = [
	{ to: "/", label: "Status" },
	{ to: "/topics", label: "Topics" },
];

// The embedded shell with a page in it, in a shadow root as the console mounts a plugin.
function mount(): ShadowRoot {
	const host = document.createElement("div");
	host.style.height = "300px";
	document.body.append(host);
	const root = host.attachShadow({ mode: "open" });
	const sheet = new CSSStyleSheet();
	sheet.replaceSync(styles);
	root.adoptedStyleSheets = [sheet];
	const container = document.createElement("div");
	container.style.height = "100%";
	root.append(container);

	render(
		<MemoryRouter>
			<AdminShell embedded brand="Lir" sections={sections} scopes={[]} account={{ name: "Ada" }} status={{ label: "Two factors", live: true }} signOut={{ onSignOut: () => {} }} pinned={<span>Saving</span>}>
				<div className="page">
					<p>Topics</p>
				</div>
			</AdminShell>
		</MemoryRouter>,
		{ container, baseElement: container },
	);
	return root;
}

describe("AdminShell embedded in a shadow root", () => {
	it("draws the screen without the console's parts, and the styles reach it", () => {
		const root = mount();
		expect(root.textContent).toContain("Topics");
		for (const part of [".brand", ".account", ".bottombar"]) expect(root.querySelector(part)).toBeNull();
		const shell = getComputedStyle(root.querySelector(".admin")!);
		// The background of the set the reader's scheme chooses: dark #0c0e10, light #f4f5f7.
		const background = matchMedia("(prefers-color-scheme: light)").matches ? "rgb(244, 245, 247)" : "rgb(12, 14, 16)";
		expect(shell.backgroundColor).toBe(background);
		expect(shell.height).toBe("300px");
		expect(shell.fontFamily).toContain("Roboto Variable");
		expect(getComputedStyle(document.body).backgroundColor).not.toBe(background);
	});

	it("leaves the page's one banner to the console", () => {
		const root = mount();
		expect(root.querySelector("header, [role=banner]")).toBeNull();
		expect(root.querySelector("nav")).not.toBeNull();
	});

	it.each([414, 1100, 1600])("starts the sections and ends the status at the page's edges, %i px wide", async width => {
		await page.viewport(width, 800);
		const root = mount();
		const box = (selector: string) => root.querySelector(selector)!.getBoundingClientRect();
		expect(box(".nav-item").left).toBeCloseTo(box(".page").left, 0);
		expect(box(".status").right).toBeCloseTo(box(".page").right, 0);
		expect(box(".status").top).toBeLessThan(box(".navbar").bottom);
		// What stays in view keeps to the same edges, whatever room the screen's scrollbar takes.
		expect(box(".pinned").left).toBeCloseTo(box(".page").left, 0);
		expect(box(".pinned").right).toBeCloseTo(box(".page").right, 0);
	});
});

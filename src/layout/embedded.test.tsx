//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { cleanup, render } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it } from "vitest";

import styles from "../styles/all.css?inline";
import { AdminShell } from "./AdminShell";

afterEach(() => {
	cleanup();
	document.body.replaceChildren();
});

describe("AdminShell embedded in a shadow root", () => {
	it("draws the screen without the console's parts, and the styles reach it", () => {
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
				<AdminShell embedded brand="Lir" sections={[]} scopes={[]} account={{ name: "Ada" }} signOut={{ onSignOut: () => {} }}>
					<p>Topics</p>
				</AdminShell>
			</MemoryRouter>,
			{ container, baseElement: container },
		);

		expect(root.textContent).toContain("Topics");
		for (const part of [".brand", ".account", ".bottombar"]) expect(root.querySelector(part)).toBeNull();
		const shell = getComputedStyle(root.querySelector(".admin")!);
		expect(shell.backgroundColor).toBe("rgb(12, 14, 16)");
		expect(shell.height).toBe("300px");
		expect(shell.fontFamily).toContain("Roboto Variable");
		expect(getComputedStyle(document.body).backgroundColor).not.toBe("rgb(12, 14, 16)");
	});
});

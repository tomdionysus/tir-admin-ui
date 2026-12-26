//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The theme and the components asked for by the projects in the ruling of 2026-12-25: one look for
// every service's admin.

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";

import styles from "../styles/all.css?inline";
import { AdminShell } from "../layout/AdminShell";
import { FrameBar, FrameEnded, FramePage } from "../layout/Frame";
import { visible, type Section } from "../lib/sections";
import { Heading, refusedText } from "../screens/Reading";
import { Details, Disclosure, Fields, Preformatted } from "./Blocks";
import { FormDialog } from "./Confirm";
import { SuggestInput } from "./SuggestInput";

afterEach(cleanup);

// The library's styles on the page, as a standalone page has them.
function styled() {
	const sheet = document.createElement("style");
	sheet.textContent = styles;
	document.head.append(sheet);
	return () => sheet.remove();
}

describe("the theme", () => {
	it("draws text at the one base size, gives bold back, and breaks a long value in a table's cell", () => {
		const unstyle = styled();
		try {
			render(
				<div>
					<p>
						Plain <strong>bold</strong>
					</p>
					<table className="data-table">
						<tbody>
							<tr>
								<td>v=DKIM1;k=ed25519;p=11qYAYKxCrfVS/7TyWQHOg7hcvPapiMlrwIaaPcHURo</td>
							</tr>
						</tbody>
					</table>
				</div>,
			);
			expect(getComputedStyle(document.body).fontSize).toBe("14px");
			expect(getComputedStyle(screen.getByText("bold")).fontWeight).toBe("600");
			expect(getComputedStyle(document.querySelector("td")!).overflowWrap).toBe("anywhere");
			expect(getComputedStyle(document.documentElement).colorScheme).toBe("light dark");
		} finally {
			unstyle();
		}
	});

	it("names the same colours again for a reader who asks for light", () => {
		const unstyle = styled();
		try {
			const sheet = [...document.styleSheets].at(-1)!;
			const rules = (list: CSSRuleList): CSSRule[] => [...list].flatMap(rule => ("cssRules" in rule ? [rule, ...rules((rule as CSSGroupingRule).cssRules)] : [rule]));
			const light = rules(sheet.cssRules).find(rule => rule instanceof CSSMediaRule && rule.conditionText.includes("prefers-color-scheme: light")) as CSSMediaRule | undefined;
			expect(light).toBeTruthy();
			const declared = (light!.cssRules[0] as CSSStyleRule).style;
			for (const name of ["--bg", "--surface", "--text", "--good", "--warn", "--bad", "--unknown"]) expect(declared.getPropertyValue(name)).not.toBe("");
		} finally {
			unstyle();
		}
	});
});

describe("FormDialog", () => {
	it("submits by Enter in a field, after the browser's own checks", async () => {
		const submitted = vi.fn();
		function Form() {
			return (
				<FormDialog title="New domain" action="Add" onSubmit={submitted} onCancel={() => {}}>
					<label className="field">
						<span>Name</span>
						<input name="name" required />
					</label>
				</FormDialog>
			);
		}
		render(<Form />);
		const field = screen.getByRole("textbox", { name: "Name" });
		await expect.poll(() => document.activeElement).toBe(field);
		await userEvent.keyboard("{Enter}");
		expect(submitted).not.toHaveBeenCalled();
		await userEvent.type(field, "example.com{Enter}");
		await expect.poll(() => submitted.mock.calls.length).toBe(1);
	});

	it("cancels on Escape, and holds its button while busy", async () => {
		const submitted = vi.fn();
		const cancelled = vi.fn();
		render(
			<FormDialog title="New domain" action="Add" busy onSubmit={submitted} onCancel={cancelled}>
				<input aria-label="Name" />
			</FormDialog>,
		);
		const add = screen.getByRole("button", { name: "Add" }) as HTMLButtonElement;
		expect(add.disabled).toBe(true);
		fireEvent.submit(add.form!);
		expect(submitted).not.toHaveBeenCalled();
		await userEvent.keyboard("{Escape}");
		await expect.poll(() => cancelled.mock.calls.length).toBe(1);
	});
});

describe("Heading", () => {
	it("draws the screen's own buttons beside Read again, and neither when it has none", () => {
		const again = vi.fn();
		const { rerender } = render(
			<Heading title="Domains" again={again}>
				<button type="button">Add</button>
			</Heading>,
		);
		const buttons = screen.getAllByRole("button").map(button => button.textContent);
		expect(buttons).toEqual(["Add", "Read again"]);
		fireEvent.click(screen.getByText("Read again"));
		expect(again).toHaveBeenCalledTimes(1);
		rerender(<Heading title="Domains" />);
		expect(screen.queryAllByRole("button")).toHaveLength(0);
		expect(document.querySelector(".actions")).toBeNull();
	});

	it("says which scope a refused reading lacks", () => {
		expect(refusedText(["lir:read", "lir:admin"], "topics")).toBe("Your scopes include neither lir:read nor lir:admin, one of which reading topics needs.");
	});
});

describe("the blocks", () => {
	it("draws fields with what goes beside a value, in a grid and in a cell", () => {
		const fields = [
			{ label: "State", value: "running", beside: <span className="pill good">up</span> },
			{ label: "Key", value: "abc", mono: true },
		];
		render(
			<>
				<Details fields={fields} />
				<Fields fields={fields} />
			</>,
		);
		for (const list of [document.querySelector("dl.details")!, document.querySelector("dl.fields")!]) {
			expect([...list.querySelectorAll("dt")].map(term => term.textContent)).toEqual(["State", "Key"]);
			expect(list.querySelector("dd .pill")?.textContent).toBe("up");
			expect(list.querySelectorAll("dd")[1]!.className).toBe("mono");
		}
	});

	it("keeps preformatted text as written, and opens a disclosure on asking", () => {
		render(
			<>
				<Preformatted label="Query">{"SELECT 1\n  FROM t"}</Preformatted>
				<Disclosure summary="Raw record">
					<p>inside</p>
				</Disclosure>
			</>,
		);
		expect(screen.getByLabelText("Query").textContent).toBe("SELECT 1\n  FROM t");
		const details = document.querySelector("details")!;
		expect(details.open).toBe(false);
		fireEvent.click(screen.getByText("Raw record"));
		expect(details.open).toBe(true);
	});

	it("ties a suggestion list to its input", () => {
		render(<SuggestInput aria-label="Domain" suggestions={["a.example", "b.example"]} value="" onChange={() => {}} />);
		const input = screen.getByRole("combobox", { name: "Domain" }) as HTMLInputElement;
		expect(input.list).not.toBeNull();
		expect([...input.list!.options].map(option => option.value)).toEqual(["a.example", "b.example"]);
	});
});

describe("a second level of sections", () => {
	const sections: Section[] = [
		{ to: "/", label: "Overview" },
		{
			to: "/mail",
			label: "Mail",
			sections: [
				{ to: "/mail/domains", label: "Domains", scope: "mail:read" },
				{ to: "/mail/keys", label: "Keys", scope: "mail:admin" },
			],
		},
	];

	it("keeps an open section's own sections a person may read, and hides one with none left", () => {
		expect(visible(sections, ["mail:read"])[1]!.sections!.map(section => section.label)).toEqual(["Domains"]);
		expect(visible(sections, []).map(section => section.label)).toEqual(["Overview"]);
	});

	it("shows the second level under the bar while its section is open, and what is pinned on every screen", () => {
		const shell = (path: string) => (
			<MemoryRouter initialEntries={[path]}>
				<AdminShell brand="Mail" sections={sections} scopes={["mail:read", "mail:admin"]} account={{ name: "tom" }} pinned={<p>Call in progress</p>} embedded>
					<p>screen</p>
				</AdminShell>
			</MemoryRouter>
		);
		const { unmount } = render(shell("/mail/domains"));
		const sub = screen.getByRole("navigation", { name: "Mail" });
		expect([...sub.querySelectorAll("a")].map(link => link.textContent)).toEqual(["Domains", "Keys"]);
		expect(screen.getByText("Call in progress")).toBeTruthy();
		unmount();
		render(shell("/"));
		expect(screen.queryByRole("navigation", { name: "Mail" })).toBeNull();
		expect(screen.getByText("Call in progress")).toBeTruthy();
	});
});

describe("the frame", () => {
	it("draws the host's bar, why the sign-on ended, and a page with only a message", () => {
		const out = vi.fn();
		const again = vi.fn();
		render(
			<>
				<FrameBar name="Tir Admin" nav={<a href="/x">Lir</a>} account={{ name: "tom", onSignOut: out }} />
				<FrameEnded again={again}>Your sign-on has ended.</FrameEnded>
				<FramePage title="Not signed on" message="Lugh said no." />
			</>,
		);
		expect(screen.getByRole("navigation", { name: "Services" }).textContent).toBe("Lir");
		fireEvent.click(screen.getByText("Sign out"));
		fireEvent.click(screen.getByText("Sign on again"));
		expect([out.mock.calls.length, again.mock.calls.length]).toEqual([1, 1]);
		expect(screen.getAllByRole("alert").map(alert => alert.textContent)).toEqual(["Your sign-on has ended.Sign on again", "Not signed onLugh said no."]);
	});
});

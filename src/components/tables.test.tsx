//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useCursorPages, type Page } from "../hooks/useCursorPages";
import { listParams, type ListQuery } from "../lib/listQuery";
import { TimerContext } from "../hooks/useTimer";
import { FakeTimer } from "../lib/fakeTimer";
import { DataTable, type Column } from "./DataTable";
import { DetailPanel } from "./DetailPanel";
import { SecretOnce } from "./SecretOnce";
import { StatusPill } from "./StatusPill";

afterEach(cleanup);

type Topic = { name: string; subscribers: number };
const topics: Topic[] = [
	{ name: "lir/b", subscribers: 3 },
	{ name: "lir/a", subscribers: 10 },
	{ name: "mimir/c", subscribers: 1 },
];
const columns: Column<Topic>[] = [
	{ key: "name", label: "Topic", sortBy: row => row.name },
	{ key: "subscribers", label: "Subscribers", sortBy: row => row.subscribers },
];
const names = () => screen.getAllByRole("row").slice(1).map(row => row.querySelector("td")!.textContent);

describe("DataTable", () => {
	it("sorts by a column, ascending then descending", () => {
		render(<DataTable columns={columns} rows={topics} rowKey={row => row.name} />);
		expect(names()).toEqual(["lir/b", "lir/a", "mimir/c"]);
		fireEvent.click(screen.getByRole("button", { name: "Subscribers" }));
		expect(names()).toEqual(["mimir/c", "lir/b", "lir/a"]);
		fireEvent.click(screen.getByRole("button", { name: "Subscribers" }));
		expect(names()).toEqual(["lir/a", "lir/b", "mimir/c"]);
		expect(screen.getByRole("columnheader", { name: "Subscribers" }).getAttribute("aria-sort")).toBe("descending");
	});

	it("filters by what the person types, and says so when nothing is left", () => {
		render(<DataTable columns={columns} rows={topics} rowKey={row => row.name} filterText={row => row.name} label="topics" empty="No topics" />);
		fireEvent.change(screen.getByLabelText("Find in topics"), { target: { value: "LIR/" } });
		expect(names()).toEqual(["lir/b", "lir/a"]);
		fireEvent.change(screen.getByLabelText("Find in topics"), { target: { value: "kvasir" } });
		expect(screen.getByText("No topics")).toBeTruthy();
	});

	it("opens a row", () => {
		const opened = vi.fn();
		render(<DataTable columns={columns} rows={topics} rowKey={row => row.name} onRowClick={opened} />);
		fireEvent.click(screen.getByText("lir/a"));
		expect(opened).toHaveBeenCalledWith(topics[1]);
	});

	it("opens a row by keyboard, and leaves Enter on a button in the row to the button", () => {
		const opened = vi.fn();
		const withButton: Column<Topic>[] = [...columns, { key: "act", label: "Act", render: row => <button type="button">Empty {row.name}</button> }];
		render(<DataTable columns={withButton} rows={topics} rowKey={row => row.name} onRowClick={opened} />);
		const row = screen.getByText("lir/a").closest("tr")!;
		row.focus();
		expect(document.activeElement).toBe(row);
		fireEvent.keyDown(screen.getByRole("button", { name: "Empty lir/a" }), { key: "Enter" });
		expect(opened).not.toHaveBeenCalled();
		fireEvent.keyDown(row, { key: "Enter" });
		expect(opened).toHaveBeenCalledExactlyOnceWith(topics[1]);
	});

	it("leaves a click on a button in the row to the button", () => {
		const opened = vi.fn();
		const emptied = vi.fn();
		const withButton: Column<Topic>[] = [...columns, { key: "act", label: "Act", render: row => <button type="button" onClick={() => emptied(row)}>Empty {row.name}</button> }];
		render(<DataTable columns={withButton} rows={topics} rowKey={row => row.name} onRowClick={opened} />);
		fireEvent.click(screen.getByRole("button", { name: "Empty lir/a" }));
		expect(emptied).toHaveBeenCalledExactlyOnceWith(topics[1]);
		expect(opened).not.toHaveBeenCalled();
	});

	it("shows what is open under its row, across the table, and says which rows are open", () => {
		render(
			<DataTable columns={columns} rows={topics} rowKey={row => row.name} onRowClick={() => {}} expanded={row => row.name === "lir/a" && <p>Retention</p>} />,
		);
		const row = screen.getByText("lir/a").closest("tr")!;
		const under = screen.getByText("Retention").closest("tr")!;
		expect(row.nextElementSibling).toBe(under);
		expect(under.querySelector("td")!.colSpan).toBe(2);
		expect(row.getAttribute("aria-expanded")).toBe("true");
		expect(screen.getByText("lir/b").closest("tr")!.getAttribute("aria-expanded")).toBe("false");
		expect(screen.getAllByRole("row")).toHaveLength(5);
	});

	it("does not stop at rows that open nothing", () => {
		render(<DataTable columns={columns} rows={topics} rowKey={row => row.name} />);
		expect(screen.getByText("lir/a").closest("tr")!.hasAttribute("tabindex")).toBe(false);
	});
});

// A list the service pages by an opaque cursor, with the table it fills.
function Topics({ load }: { load: (cursor: string | undefined) => Promise<Page<Topic>> }) {
	const pages = useCursorPages(load);
	return <DataTable columns={columns} rows={pages.items} rowKey={row => row.name} paging={pages} />;
}

describe("useCursorPages", () => {
	it("goes forward by the service's cursor and back by the cursors seen, and has no next at the end", async () => {
		const served: Record<string, Page<Topic>> = {
			first: { items: [topics[0]], next: "c2" },
			c2: { items: [topics[1]], next: "c3" },
			c3: { items: [topics[2]], next: null },
		};
		const load = vi.fn(async (cursor: string | undefined) => served[cursor ?? "first"]);
		render(<Topics load={load} />);
		await waitFor(() => expect(names()).toEqual(["lir/b"]));
		expect((screen.getByRole("button", { name: "Previous" }) as HTMLButtonElement).disabled).toBe(true);

		await act(async () => fireEvent.click(screen.getByRole("button", { name: "Next" })));
		await waitFor(() => expect(names()).toEqual(["lir/a"]));
		await act(async () => fireEvent.click(screen.getByRole("button", { name: "Next" })));
		await waitFor(() => expect(names()).toEqual(["mimir/c"]));
		expect(screen.getByText("Page 3")).toBeTruthy();
		expect((screen.getByRole("button", { name: "Next" }) as HTMLButtonElement).disabled).toBe(true);

		await act(async () => fireEvent.click(screen.getByRole("button", { name: "Previous" })));
		await waitFor(() => expect(names()).toEqual(["lir/a"]));
		expect(load).toHaveBeenLastCalledWith("c2", { sort: [], filter: {}, q: "" }, expect.any(AbortSignal));
	});
});

// A list the service sorts and filters over the whole of it, with the table it fills.
function Ordered({ load }: { load: (cursor: string | undefined, query: ListQuery, signal: AbortSignal) => Promise<Page<Topic>> }) {
	const pages = useCursorPages(load, [], { sort: ["-subscribers"] });
	const sortable: Column<Topic>[] = [
		{ key: "name", label: "Topic", sortable: true },
		{ key: "subscribers", label: "Subscribers", sortable: true },
	];
	return <DataTable columns={sortable} rows={pages.items} rowKey={row => row.name} paging={pages} ordering={pages.ordering} searching={pages.searching} busy={pages.busy} label="topics" />;
}

describe("a list the service sorts and filters", () => {
	it("asks the service for the order and the search, starts again from the first page on a change, and leaves the rows as served", async () => {
		const load = vi.fn(async (cursor: string | undefined, _query: ListQuery): Promise<Page<Topic>> => (cursor ? { items: [topics[2]], next: null } : { items: topics, next: "c2" }));
		render(<Ordered load={load} />);
		await waitFor(() => expect(names()).toEqual(["lir/b", "lir/a", "mimir/c"]));
		expect(load).toHaveBeenLastCalledWith(undefined, { sort: ["-subscribers"], filter: {}, q: "" }, expect.any(AbortSignal));
		expect(screen.getByRole("columnheader", { name: "Subscribers" }).getAttribute("aria-sort")).toBe("descending");

		await act(async () => fireEvent.click(screen.getByRole("button", { name: "Next" })));
		await waitFor(() => expect(load).toHaveBeenLastCalledWith("c2", { sort: ["-subscribers"], filter: {}, q: "" }, expect.any(AbortSignal)));

		await act(async () => fireEvent.click(screen.getByRole("button", { name: "Topic" })));
		await waitFor(() => expect(load).toHaveBeenLastCalledWith(undefined, { sort: ["name"], filter: {}, q: "" }, expect.any(AbortSignal)));
		// As served: the table does not sort the page itself.
		await waitFor(() => expect(names()).toEqual(["lir/b", "lir/a", "mimir/c"]));
		expect(screen.getByRole("columnheader", { name: "Topic" }).getAttribute("aria-sort")).toBe("ascending");
		await act(async () => fireEvent.click(screen.getByRole("button", { name: "Topic" })));
		await waitFor(() => expect(load).toHaveBeenLastCalledWith(undefined, { sort: ["-name"], filter: {}, q: "" }, expect.any(AbortSignal)));

		await act(async () => fireEvent.click(screen.getByRole("button", { name: "Next" })));
		await act(async () => fireEvent.change(screen.getByLabelText("Find in topics"), { target: { value: "zz" } }));
		await waitFor(() => expect(load).toHaveBeenLastCalledWith(undefined, { sort: ["-name"], filter: {}, q: "zz" }, expect.any(AbortSignal)));
		// Not filtered here either: what the service answered is shown.
		await waitFor(() => expect(names()).toEqual(["lir/b", "lir/a", "mimir/c"]));
	});
});

describe("the find box of a list the service searches", () => {
	it("asks after a pause in typing, once, for what was typed last", () => {
		const timer = new FakeTimer();
		const search = vi.fn();
		render(
			<TimerContext.Provider value={timer}>
				<DataTable columns={columns} rows={topics} rowKey={row => row.name} searching={{ q: "", search }} label="topics" />
			</TimerContext.Provider>,
		);
		const box = screen.getByLabelText("Find in topics") as HTMLInputElement;
		fireEvent.change(box, { target: { value: "l" } });
		timer.step(200);
		fireEvent.change(box, { target: { value: "li" } });
		timer.step(200);
		expect(search).not.toHaveBeenCalled();
		expect(box.value).toBe("li");
		timer.step(100);
		expect(search).toHaveBeenCalledExactlyOnceWith("li");
	});

	it("asks at once with no timer given", () => {
		const search = vi.fn();
		render(<DataTable columns={columns} rows={topics} rowKey={row => row.name} searching={{ q: "", search }} label="topics" />);
		fireEvent.change(screen.getByLabelText("Find in topics"), { target: { value: "l" } });
		expect(search).toHaveBeenCalledExactlyOnceWith("l");
	});

	it("keeps the rows shown, marked busy, while another query is read, and ends the read it no longer wants", async () => {
		const signals: AbortSignal[] = [];
		const load = vi.fn((_cursor: string | undefined, query: ListQuery, signal: AbortSignal): Promise<Page<Topic>> => {
			signals.push(signal);
			return query.q ? new Promise(() => {}) : Promise.resolve({ items: topics, next: null });
		});
		render(<Ordered load={load} />);
		await waitFor(() => expect(names()).toEqual(["lir/b", "lir/a", "mimir/c"]));
		expect(screen.getByRole("table").getAttribute("aria-busy")).toBe("false");
		await act(async () => fireEvent.change(screen.getByLabelText("Find in topics"), { target: { value: "a" } }));
		await act(async () => fireEvent.change(screen.getByLabelText("Find in topics"), { target: { value: "ab" } }));
		expect(names()).toEqual(["lir/b", "lir/a", "mimir/c"]);
		expect(screen.getByRole("table").getAttribute("aria-busy")).toBe("true");
		expect(signals.at(-2)?.aborted).toBe(true);
		expect(signals.at(-1)?.aborted).toBe(false);
	});
});

describe("listParams", () => {
	it("writes the sort, the filters and the search as the service's lists take them", () => {
		expect(listParams({ sort: [], filter: {}, q: "" })).toBe("");
		const params = new URLSearchParams(listParams({ sort: ["state", "-id"], filter: { state: ["silent", "draining"], joined: { gte: "2026-12-01T00:00:00Z" }, rack: "a" }, q: "rack a" }));
		expect(params.get("sort")).toBe("state,-id");
		expect(params.get("filter[state]")).toBe("silent,draining");
		expect(params.get("filter[joined][gte]")).toBe("2026-12-01T00:00:00Z");
		expect(params.get("filter[rack]")).toBe("a");
		expect(params.get("q")).toBe("rack a");
	});
});

describe("DetailPanel", () => {
	it("labels each field, and copies what is worth copying", async () => {
		const written = vi.fn(async (_text: string) => {});
		render(<DetailPanel onCopy={written} title="Container" details={[{ label: "Image", value: "debian:trixie" }, { label: "Id", value: "c0ffee", copy: "c0ffee", mono: true }]} />);
		expect(screen.getByText("Image")).toBeTruthy();
		expect(screen.queryByRole("button", { name: "Copy Image" })).toBeNull();
		await act(async () => fireEvent.click(screen.getByRole("button", { name: "Copy Id" })));
		expect(written).toHaveBeenCalledWith("c0ffee");
		expect(screen.getByRole("button", { name: "Copy Id" }).textContent).toBe("Copied");
	});
});

describe("SecretOnce", () => {
	it("shows the secret until the person is done with it, and nothing without one", () => {
		const done = vi.fn();
		const { rerender, container } = render(<SecretOnce label="Its client secret, shown only now:" secret="s3cret" onDone={done} />);
		expect(screen.getByText("s3cret").className).toBe("secret-once");
		fireEvent.click(screen.getByRole("button", { name: "Done" }));
		expect(done).toHaveBeenCalledOnce();
		rerender(<SecretOnce label="Its client secret, shown only now:" secret={undefined} onDone={done} />);
		expect(container.childElementCount).toBe(0);
	});
});

describe("StatusPill", () => {
	it("takes its colour from the service's map, and is plain for a state the map does not name", () => {
		const tones = { running: "good", restarting: "warn", exited: "bad" } as const;
		render(
			<>
				<StatusPill state="running" tones={tones} />
				<StatusPill state="paused" tones={tones} label="Paused" />
			</>,
		);
		expect(screen.getByText("running").className).toBe("pill good");
		expect(screen.getByText("Paused").className).toBe("pill");
	});
});

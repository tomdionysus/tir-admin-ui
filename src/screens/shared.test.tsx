//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

/** @jsxRuntime automatic */

import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiContext } from "../hooks/useApi";
import { ApiClient } from "../lib/api";
import { FakeTimer } from "../lib/fakeTimer";
import { visible } from "../lib/sections";
import { dannanRoutes, dannanSections } from "./Dannan";
import { Overview } from "./Overview";

afterEach(cleanup);

const json = (body: unknown, status = 200) => () => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const never = () => new Promise<Response>(() => {});
const refused = json({ error: { code: "forbidden", message: "Not yours" } }, 403);
const failing = json({ error: { code: "unavailable", message: "The store cannot be reached" } }, 503);

const whoami = { subject: "person-1", name: "Ada", scopes: ["lir:read", "lir:admin"] };
const node = {
	id: "node-1",
	version: "1.0.0",
	uptime_s: 3 * 86400 + 4 * 3600 + 5,
	checks: [
		{ name: "store", ok: true, detail: null },
		{ name: "disk", ok: false, detail: "92% full" },
	],
};
const cluster = {
	id: "lir",
	items: [
		{ id: "node-1", address: "10.0.0.1:7400", state: "up", version: "1.0.0" },
		{ id: "node-2", address: "10.0.0.2:7400", state: "down", version: "1.0.0" },
	],
	next: null,
};
const member = (id: string, state: string, more: object = {}) => ({
	id,
	failure_domain: "rack-a",
	capabilities: ["inbound"],
	incarnation: "7f3a",
	path_class: "public",
	vote: "voting",
	reachable: true,
	state,
	absent_for_ms: null,
	...more,
});
const members = {
	items: [
		member("node-1", "present"),
		member("node-2", "silent", { reachable: false, absent_for_ms: 252000, capabilities: ["relay", "bit:9"] }),
		member("node-0", "present"),
		member("node-3", "draining", { vote: "leaving" }),
	],
	next: null,
};
const peers = {
	path_class: "punchable",
	items: [
		{ id: "node-2", direct: true, inbound_capable: true, lanes: { control: "punched", data: "relayed" }, rtt_ms: 18 },
		{ id: "node-3", direct: false, inbound_capable: false, lanes: { control: null, data: null }, rtt_ms: null },
	],
	next: null,
};
const partition = { reading: "minority", majority: false, members: 3, voting: 3, reachable: 1, unreachable: ["node-2", "node-3"], departed: [], draining: [], read_unix_ms: 1797148800000 };
const clock = {
	issuing: false,
	out_of_bounds: true,
	why: "out_of_bounds",
	wall_unix_ms: 1797148800000,
	offset_bound_ms: 2000,
	max_ahead_ms: 5000,
	offsets: [
		{ id: "node-2", offset_ms: -3 },
		{ id: "node-3", offset_ms: 2500 },
		{ id: "node-4", offset_ms: 40 },
	],
	not_merged: 1,
	overflows: 2,
	raises_off_loop: 3,
};

// Members as Dannan's contract orders them by default, asked for in so many words.
const MEMBERS = "/api/v1/dannan/members?limit=50&sort=state%2Cid";

// The service, answering each path as the test says; a test changes an answer to see it read again.
function service() {
	const answers: Record<string, () => Response | Promise<Response>> = {
		"/api/v1/whoami": json(whoami),
		"/api/v1/node": json(node),
		"/api/v1/cluster?limit=50": json(cluster),
		[MEMBERS]: json(members),
		"/api/v1/dannan/peers?limit=50": json(peers),
		"/api/v1/dannan/partition": json(partition),
		"/api/v1/dannan/clock": json(clock),
	};
	const asked: string[] = [];
	const fetcher = async (input: RequestInfo | URL) => {
		const url = String(input);
		asked.push(url);
		const answer = answers[url];
		return answer ? answer() : json({ error: { code: "not_found", message: `no ${url}` } }, 404)();
	};
	const api = new ApiClient(fetcher as typeof fetch, new FakeTimer());
	return { answers, asked, api };
}

function show(api: ApiClient, path: string, copy?: (text: string) => Promise<void>) {
	const routes = [{ index: true, element: <Overview service="lir" dannan {...(copy && { copy })} /> }, ...dannanRoutes("lir", copy ? { copy } : {})];
	const router = createMemoryRouter([{ path: "/", children: routes }], { initialEntries: [path] });
	return render(
		<ApiContext.Provider value={api}>
			<RouterProvider router={router} />
		</ApiContext.Provider>,
	);
}

const region = (name: string) => screen.getByRole("region", { name });
const firstCells = (table: HTMLElement) => within(table).getAllByRole("row").slice(1).map(row => row.querySelector("td")!.textContent);

// Each place a reading is drawn: where it is, what it reads, and something it shows once read.
type Place = { name: string; path: string; reads: string; read: string; within?: string; broken: () => Response; field: string };
const places: Place[] = [
	{ name: "You", path: "/", reads: "/api/v1/whoami", within: "You", read: "Ada", broken: json({ ...whoami, scopes: "lir:read" }), field: "scopes" },
	{ name: "This node", path: "/", reads: "/api/v1/node", within: "This node", read: "3 d 4 h", broken: json({ ...node, uptime_s: "1" }), field: "uptime_s" },
	{ name: "The cluster", path: "/", reads: "/api/v1/cluster?limit=50", within: "The cluster", read: "10.0.0.2:7400", broken: json({ ...cluster, next: 3 }), field: "next" },
	{ name: "Members", path: "/dannan/members", reads: MEMBERS, read: "4 m 12 s", broken: json({ items: [{ ...members.items[0], reachable: "yes" }], next: null }), field: "items[0].reachable" },
	{ name: "Peers", path: "/dannan/peers", reads: "/api/v1/dannan/peers?limit=50", read: "18 ms", broken: json({ ...peers, items: [{ ...peers.items[0], lanes: null }] }), field: "items[0].lanes" },
	{ name: "Partition", path: "/dannan/partition", reads: "/api/v1/dannan/partition", read: "This node acts for nobody", broken: json({ ...partition, majority: 0 }), field: "majority" },
	{ name: "Clock", path: "/dannan/clock", reads: "/api/v1/dannan/clock", read: "Issues no timestamps", broken: json({ ...clock, offsets: null }), field: "offsets" },
];

const scoped = (place: Place) => (place.within ? within(region(place.within)) : screen);

describe.each(places)("$name", place => {
	it("says what it is reading, and draws nothing else, until it is read", async () => {
		const { answers, api } = service();
		answers[place.reads] = never;
		show(api, place.path);
		await waitFor(() => expect(scoped(place).getByText(/^Reading /)).toBeTruthy());
		expect(scoped(place).queryByRole("table")).toBeNull();
		expect(scoped(place).queryByText(place.read)).toBeNull();
	});

	it("draws the answer once read", async () => {
		const { api } = service();
		show(api, place.path);
		expect(await scoped(place).findByText(place.read)).toBeTruthy();
	});

	it("names the scope it needs when the service refuses it", async () => {
		const { answers, api } = service();
		answers[place.reads] = refused;
		show(api, place.path);
		expect(await scoped(place).findByText(/include neither lir:read nor lir:admin, one of which reading /)).toBeTruthy();
		expect(scoped(place).queryByText(place.read)).toBeNull();
	});

	it("says why it failed, and reads again when asked, keeping nothing from before", async () => {
		const { answers, asked, api } = service();
		answers[place.reads] = failing;
		show(api, place.path);
		expect(await scoped(place).findByText("The store cannot be reached")).toBeTruthy();
		answers[place.reads] = json({ error: { code: "busy", message: "Busy now" } }, 503);
		const before = asked.filter(url => url === place.reads).length;
		fireEvent.click(scoped(place).getByRole("button", { name: "Try again" }));
		expect(await scoped(place).findByText("Busy now")).toBeTruthy();
		expect(scoped(place).queryByText("The store cannot be reached")).toBeNull();
		expect(asked.filter(url => url === place.reads).length).toBe(before + 1);
		answers[place.reads] = service().answers[place.reads];
		fireEvent.click(scoped(place).getByRole("button", { name: "Try again" }));
		expect(await scoped(place).findByText(place.read)).toBeTruthy();
		expect(scoped(place).queryByText("Busy now")).toBeNull();
	});

	it("fails an answer of the wrong shape, naming the field", async () => {
		const { answers, api } = service();
		answers[place.reads] = place.broken;
		show(api, place.path);
		expect(await scoped(place).findByText(new RegExp(`${place.field.replace(/[[\]]/g, "\\$&")} `))).toBeTruthy();
		expect(scoped(place).queryByText(place.read)).toBeNull();
	});
});

describe("Overview", () => {
	it("draws the node and the person when the cluster fails", async () => {
		const { answers, api } = service();
		answers["/api/v1/cluster?limit=50"] = failing;
		show(api, "/");
		expect(await within(region("The cluster")).findByText("The store cannot be reached")).toBeTruthy();
		expect(await within(region("This node")).findByText("node-1")).toBeTruthy();
		expect(within(region("You")).getByText("Ada")).toBeTruthy();
	});

	it("shows who you are, your subject and scopes, and the subject alone when there is no name", async () => {
		const { answers, api } = service();
		show(api, "/");
		const you = region("You");
		expect(await within(you).findByText("Ada")).toBeTruthy();
		expect(within(you).getByText("person-1")).toBeTruthy();
		expect(within(you).getByText("lir:admin")).toBeTruthy();
		cleanup();
		answers["/api/v1/whoami"] = json({ ...whoami, name: null });
		show(api, "/");
		expect((await within(region("You")).findAllByText("person-1")).length).toBe(1);
		cleanup();
		const { name: _left, ...nameless } = whoami;
		answers["/api/v1/whoami"] = json(nameless);
		show(api, "/");
		expect(await within(region("You")).findByText("lir:admin")).toBeTruthy();
		expect(within(region("You")).getAllByText("person-1").length).toBe(1);
	});

	it("shows the node's checks by their outcome, with the detail given", async () => {
		const { api } = service();
		show(api, "/");
		const here = region("This node");
		const disk = await within(here).findByText("disk");
		expect(disk.className).toBe("pill bad");
		expect(within(here).getByText("store").className).toBe("pill good");
		expect(within(here).getByText("92% full")).toBeTruthy();
		expect(within(here).getByText("1.0.0")).toBeTruthy();
	});

	it("marks this node among the members, and colours each state", async () => {
		const { api } = service();
		show(api, "/");
		const table = await within(region("The cluster")).findByRole("table");
		const rows = within(table).getAllByRole("row");
		expect(rows[1].textContent).toContain("this node");
		expect(rows[2].textContent).not.toContain("this node");
		expect(within(rows[2]).getByText("down").className).toBe("pill bad");
		expect(within(region("The cluster")).getByText("lir")).toBeTruthy();
	});

	it("pages the members by the service's cursor", async () => {
		const { answers, asked, api } = service();
		answers["/api/v1/cluster?limit=50"] = json({ ...cluster, next: "c2" });
		answers["/api/v1/cluster?limit=50&cursor=c2"] = json({ id: "lir", items: [{ id: "node-9", address: "10.0.0.9:7400", state: "joining", version: "1.0.0" }], next: null });
		show(api, "/");
		fireEvent.click(await within(region("The cluster")).findByRole("button", { name: "Next" }));
		expect(await within(region("The cluster")).findByText("node-9")).toBeTruthy();
		expect(within(region("The cluster")).getByText("joining").className).toBe("pill unknown");
		expect(asked).toContain("/api/v1/cluster?limit=50&cursor=c2");
	});

	it("with Dannan, shows the partition and the clock, each linking to its screen, each failing alone", async () => {
		const { answers, api } = service();
		answers["/api/v1/dannan/clock"] = failing;
		show(api, "/");
		const panel = region("Dannan");
		expect((await within(panel).findByText("minority")).className).toBe("pill bad");
		expect(within(panel).getByRole("link", { name: "Partition" }).getAttribute("href")).toBe("/dannan/partition");
		expect(within(panel).getByRole("link", { name: "Clock" }).getAttribute("href")).toBe("/dannan/clock");
		expect(within(panel).getByText("The store cannot be reached")).toBeTruthy();
	});

	it("reads everything again from its heading", async () => {
		const { asked, api } = service();
		show(api, "/");
		await within(region("The cluster")).findByText("node-2");
		const before = asked.length;
		fireEvent.click(screen.getByRole("button", { name: "Read again" }));
		await waitFor(() => expect(asked.length).toBe(before + 5));
	});

	it("copies an id or an address when given a way to", async () => {
		const { api } = service();
		const copy = vi.fn(async (_: string) => {});
		show(api, "/", copy);
		fireEvent.click(await within(region("The cluster")).findByRole("button", { name: "Copy 10.0.0.2:7400" }));
		expect(copy).toHaveBeenCalledWith("10.0.0.2:7400");
	});

	it("has no copy buttons without a way to copy", async () => {
		const { api } = service();
		show(api, "/");
		await within(region("The cluster")).findByText("node-2");
		expect(screen.queryByRole("button", { name: /^Copy/ })).toBeNull();
	});

	it("draws a service's text as text, never as markup", async () => {
		const { answers, api } = service();
		answers["/api/v1/whoami"] = json({ ...whoami, name: "<b>Ada</b>" });
		show(api, "/");
		expect(await within(region("You")).findByText("<b>Ada</b>")).toBeTruthy();
	});
});

describe("the Dannan screens", () => {
	it("say whose reading it is", async () => {
		const { api } = service();
		show(api, "/dannan/members");
		expect(await screen.findByText(/The reading of node-1, the node that answered/)).toBeTruthy();
	});

	it("Members: asks the service for its order by state then id, shows them as served, and shows the absence", async () => {
		const { asked, api } = service();
		show(api, "/dannan/members");
		const table = await screen.findByRole("table");
		expect(asked).toContain(MEMBERS);
		expect(firstCells(table)).toEqual(["node-1", "node-2", "node-0", "node-3"]);
		expect(within(table).getByRole("columnheader", { name: "State" }).getAttribute("aria-sort")).toBe("ascending");
		const silent = within(table).getAllByRole("row")[2];
		expect(within(silent).getByText("silent").className).toBe("pill bad");
		expect(within(silent).getByText("4 m 12 s")).toBeTruthy();
		expect(within(silent).getByText("bit:9")).toBeTruthy();
		expect(within(within(table).getAllByRole("row")[4]).getByText("draining").className).toBe("pill warn");
	});

	it("Members: asks the service for another order by a column, from the first page", async () => {
		const { answers, asked, api } = service();
		answers[MEMBERS] = json({ ...members, next: "c2" });
		answers["/api/v1/dannan/members?limit=50&cursor=c2&sort=state%2Cid"] = json({ items: [member("node-9", "present")], next: null });
		answers["/api/v1/dannan/members?limit=50&sort=-state"] = json(members);
		answers["/api/v1/dannan/members?limit=50&sort=absent_for_ms"] = json(members);
		show(api, "/dannan/members");
		fireEvent.click(await screen.findByRole("button", { name: "Next" }));
		expect(await screen.findByText("node-9")).toBeTruthy();
		fireEvent.click(screen.getByRole("button", { name: "State" }));
		expect(await screen.findByText("node-1")).toBeTruthy();
		expect(asked.at(-1)).toBe("/api/v1/dannan/members?limit=50&sort=-state");
		expect(screen.getByRole("columnheader", { name: "State" }).getAttribute("aria-sort")).toBe("descending");
		fireEvent.click(screen.getByRole("button", { name: "Absent for" }));
		await waitFor(() => expect(asked.at(-1)).toBe("/api/v1/dannan/members?limit=50&sort=absent_for_ms"));
		expect(screen.queryByRole("button", { name: "Capabilities" })).toBeNull();
	});

	it("Members: finds by what is typed through the service, keeping the rows shown, marked busy, until it answers", async () => {
		const { answers, asked, api } = service();
		let answer = (_: Response) => {};
		answers[`${MEMBERS}&q=node-2`] = () => new Promise<Response>(resolve => (answer = resolve));
		show(api, "/dannan/members");
		const table = await screen.findByRole("table");
		fireEvent.change(screen.getByLabelText("Find in Members"), { target: { value: "node-2" } });
		await waitFor(() => expect(asked.at(-1)).toBe(`${MEMBERS}&q=node-2`));
		expect(screen.getByRole("table")).toBe(table);
		expect(table.getAttribute("aria-busy")).toBe("true");
		expect(firstCells(table)).toEqual(["node-1", "node-2", "node-0", "node-3"]);
		answer(json({ items: [members.items[1]], next: null })());
		await waitFor(() => expect(firstCells(screen.getByRole("table"))).toEqual(["node-2"]));
		expect(screen.getByRole("table").getAttribute("aria-busy")).toBe("false");
		expect((screen.getByLabelText("Find in Members") as HTMLInputElement).value).toBe("node-2");
	});

	it("Members: keeps those in one state, through the service", async () => {
		const { answers, asked, api } = service();
		answers[`${MEMBERS}&filter%5Bstate%5D=silent`] = json({ items: [members.items[1]], next: null });
		show(api, "/dannan/members");
		await screen.findByRole("table");
		fireEvent.change(screen.getByLabelText("State"), { target: { value: "silent" } });
		await waitFor(() => expect(firstCells(screen.getByRole("table"))).toEqual(["node-2"]));
		expect(asked.at(-1)).toBe(`${MEMBERS}&filter%5Bstate%5D=silent`);
		fireEvent.change(screen.getByLabelText("State"), { target: { value: "" } });
		await waitFor(() => expect(asked.at(-1)).toBe(MEMBERS));
	});

	it("Peers: finds by what is typed, through the service", async () => {
		const { answers, asked, api } = service();
		answers["/api/v1/dannan/peers?limit=50&q=node-3"] = json({ ...peers, items: [peers.items[1]] });
		show(api, "/dannan/peers");
		await screen.findByRole("table");
		fireEvent.change(screen.getByLabelText("Find in Peers"), { target: { value: "node-3" } });
		await waitFor(() => expect(asked.at(-1)).toBe("/api/v1/dannan/peers?limit=50&q=node-3"));
		await waitFor(() => expect(within(screen.getByRole("table")).getAllByRole("row")).toHaveLength(2));
	});

	it("Peers: asks the service for an order by a column", async () => {
		const { answers, asked, api } = service();
		answers["/api/v1/dannan/peers?limit=50&sort=rtt_ms"] = json(peers);
		show(api, "/dannan/peers");
		fireEvent.click(await screen.findByRole("button", { name: "Round trip" }));
		await waitFor(() => expect(asked.at(-1)).toBe("/api/v1/dannan/peers?limit=50&sort=rtt_ms"));
		expect(await screen.findByText("18 ms")).toBeTruthy();
	});

	it("Peers: names this node's path class, and a lane with no route", async () => {
		const { api } = service();
		show(api, "/dannan/peers");
		expect(await screen.findByText(/punchable/)).toBeTruthy();
		const rows = within(screen.getByRole("table")).getAllByRole("row");
		expect(within(rows[1]).getByText("relayed").className).toBe("pill warn");
		expect(within(rows[1]).getByText("punched").className).toBe("pill good");
		expect(within(rows[2]).getAllByText("no route").map(pill => pill.className)).toEqual(["pill bad", "pill bad"]);
	});

	it("Partition: a minority acts for nobody, and lists the unreachable", async () => {
		const { api } = service();
		show(api, "/dannan/partition");
		expect((await screen.findByText("minority")).className).toBe("pill bad");
		const unreachable = screen.getByRole("region", { name: "Unreachable" });
		expect(within(unreachable).getByText("node-3")).toBeTruthy();
		expect(screen.queryByRole("region", { name: "Departed" })).toBeNull();
		expect(screen.getByText("1 of 3")).toBeTruthy();
	});

	it("Clock: says why it issues none, with the bound, and puts the largest offset first", async () => {
		const { api } = service();
		show(api, "/dannan/clock");
		expect((await screen.findByText("Issues no timestamps")).className).toBe("pill bad");
		expect(screen.getByText("its clock is more than 2000 ms from most of the cluster's")).toBeTruthy();
		const table = screen.getByRole("table");
		expect(firstCells(table)).toEqual(["node-3", "node-4", "node-2"]);
		expect(within(table).getByText("+2500 ms").className).toBe("tone bad");
		expect(within(table).getByText("-3 ms").className).toBe("tone");
		expect(within(screen.getByRole("region", { name: "Counters" })).getByText("3")).toBeTruthy();
	});

	it("Clock: says when its last timestamp is too far ahead", async () => {
		const { answers, api } = service();
		answers["/api/v1/dannan/clock"] = json({ ...clock, out_of_bounds: false, why: "ahead" });
		show(api, "/dannan/clock");
		expect(await screen.findByText("its last timestamp is more than 5000 ms ahead of its clock")).toBeTruthy();
	});

	it("give each screen's section the service's read or admin scope", () => {
		const scope = ["lir:read", "lir:admin"];
		expect(dannanSections("lir")).toEqual([
			{ to: "dannan/members", label: "Members", scope },
			{ to: "dannan/peers", label: "Peers", scope },
			{ to: "dannan/partition", label: "Partition", scope },
			{ to: "dannan/clock", label: "Clock", scope },
		]);
	});

	it("show their sections to a person with the admin scope alone, and to nobody with neither", () => {
		expect(visible(dannanSections("lir"), ["lir:admin"]).length).toBe(4);
		expect(visible(dannanSections("lir"), ["lir:read"]).length).toBe(4);
		expect(visible(dannanSections("lir"), ["mimir:admin"])).toEqual([]);
	});
});

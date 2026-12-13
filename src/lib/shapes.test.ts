//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { describe, expect, it } from "vitest";

import { duration, offset } from "./format";
import { clockShape, membersShape, nodeShape, peersShape, ShapeError } from "./shapes";

const node = { id: "node-1", version: "1.0.0", uptime_s: 3600, checks: [{ name: "store", ok: true, detail: null }] };

describe("the answers' shapes", () => {
	it("reads an answer, and lets a field it does not know by", () => {
		expect(nodeShape({ ...node, region: "eu" }, "")).toEqual(node);
	});

	it("names the field that is not as it should be", () => {
		expect(() => nodeShape({ ...node, checks: [{ name: "store", ok: "yes", detail: null }] }, "")).toThrow(new ShapeError("checks[0].ok is not true or false"));
	});

	it("names a field that is missing", () => {
		const { uptime_s: _, ...without } = node;
		expect(() => nodeShape(without, "")).toThrow(new ShapeError("uptime_s is missing"));
	});

	it("takes null where Dannan has no value, and only there", () => {
		const member = { id: "node-2", failure_domain: null, capabilities: null, incarnation: null, path_class: null, vote: "voting", reachable: true, state: "present", absent_for_ms: null };
		expect(membersShape({ items: [member], next: null }, "").items[0]).toEqual(member);
		expect(() => membersShape({ items: [{ ...member, vote: null }], next: null }, "")).toThrow(new ShapeError("items[0].vote is not text"));
	});

	it("reads a lane with no route as null", () => {
		const peers = { path_class: "punchable", items: [{ id: "node-2", direct: false, inbound_capable: true, lanes: { control: null, data: "relayed" }, rtt_ms: null }], next: null };
		expect(peersShape(peers, "").items[0].lanes).toEqual({ control: null, data: "relayed" });
	});

	it("does not take a number that is not one", () => {
		const clock = { issuing: true, out_of_bounds: false, why: null, wall_unix_ms: 1, offset_bound_ms: 2000, max_ahead_ms: 5000, offsets: [{ id: "node-2", offset_ms: "3" }], not_merged: 0, overflows: 0, raises_off_loop: 0 };
		expect(() => clockShape(clock, "")).toThrow(new ShapeError("offsets[0].offset_ms is not a number"));
	});

	it("does not take a list that is not one, or an answer that is not an object", () => {
		expect(() => nodeShape({ ...node, checks: {} }, "")).toThrow(new ShapeError("checks is not a list"));
		expect(() => nodeShape([], "")).toThrow(new ShapeError("the answer is not an object"));
	});
});

describe("durations and offsets", () => {
	it("gives the two largest units", () => {
		expect(duration((3 * 86400 + 4 * 3600 + 5) * 1000)).toBe("3 d 4 h");
		expect(duration(252000)).toBe("4 m 12 s");
		expect(duration(3600000)).toBe("1 h");
		expect(duration(400)).toBe("0 s");
	});

	it("signs an offset", () => {
		expect(offset(3)).toBe("+3 ms");
		expect(offset(-3)).toBe("-3 ms");
		expect(offset(0)).toBe("0 ms");
	});
});

//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The answers every service gives to the shared screens (tir-admin's docs/admin-api.md), read strictly:
// a field missing, or of another kind, fails the answer, naming the field; a field not named here is let
// by, as a newer service may add one. A value of a known kind but not one of the values listed (a
// state a newer Dannan says) is drawn plain, not refused.

import type { ApiClient } from "./api";
import { listParams, noQuery, type ListQuery } from "./listQuery";
import type { Page } from "../hooks/useCursorPages";

export class ShapeError extends Error {}

// A reader of one value, given where it is, for the message.
export type Read<T> = (value: unknown, at: string) => T;

function fail(value: unknown, at: string, wanted: string): never {
	if (at === "") throw new ShapeError(`the answer is not ${wanted}`);
	throw new ShapeError(value === undefined ? `${at} is missing` : `${at} is not ${wanted}`);
}

const text: Read<string> = (value, at) => (typeof value === "string" ? value : fail(value, at, "text"));
const number: Read<number> = (value, at) => (typeof value === "number" && Number.isFinite(value) ? value : fail(value, at, "a number"));
const flag: Read<boolean> = (value, at) => (typeof value === "boolean" ? value : fail(value, at, "true or false"));

function orNull<T>(read: Read<T>): Read<T | null> {
	return (value, at) => (value === null ? null : read(value, at));
}

function list<T>(read: Read<T>): Read<T[]> {
	return (value, at) => (Array.isArray(value) ? value.map((item, i) => read(item, `${at}[${i}]`)) : fail(value, at, "a list"));
}

function record<T>(fields: { [K in keyof T]-?: Read<T[K]> }): Read<T> {
	return (value, at) => {
		if (typeof value !== "object" || value === null || Array.isArray(value)) fail(value, at, "an object");
		const out = {} as T;
		for (const key in fields) out[key] = fields[key]((value as Record<string, unknown>)[key], at === "" ? key : `${at}.${key}`);
		return out;
	};
}

function page<T, More = {}>(item: Read<T>, more: { [K in keyof More]-?: Read<More[K]> } = {} as never): Read<Page<T> & More> {
	return record<Page<T> & More>({ ...more, items: list(item), next: orNull(text) } as never);
}

export type Whoami = { subject: string; name: string | null; scopes: string[] };
export type Check = { name: string; ok: boolean; detail: string | null };
export type NodeReading = { id: string; version: string; uptime_s: number; checks: Check[] };
export type ClusterMember = { id: string; address: string; state: string; version: string };
export type Cluster = Page<ClusterMember> & { id: string };

export type Member = {
	id: string;
	failure_domain: string | null;
	capabilities: string[] | null;
	incarnation: string | null;
	path_class: string | null;
	vote: string;
	reachable: boolean;
	state: string;
	absent_for_ms: number | null;
};
export type Peer = { id: string; direct: boolean; inbound_capable: boolean; lanes: { control: string | null; data: string | null }; rtt_ms: number | null };
export type Peers = Page<Peer> & { path_class: string | null };
export type Partition = {
	reading: string;
	majority: boolean;
	members: number;
	voting: number;
	reachable: number;
	unreachable: string[];
	departed: string[];
	draining: string[];
	read_unix_ms: number;
};
export type Offset = { id: string; offset_ms: number };
export type Clock = {
	issuing: boolean;
	out_of_bounds: boolean;
	why: string | null;
	wall_unix_ms: number;
	offset_bound_ms: number;
	max_ahead_ms: number;
	offsets: Offset[];
	not_merged: number;
	overflows: number;
	raises_off_loop: number;
};

export const whoamiShape = record<Whoami>({ subject: text, name: orNull(text), scopes: list(text) });
export const nodeShape = record<NodeReading>({
	id: text,
	version: text,
	uptime_s: number,
	checks: list(record<Check>({ name: text, ok: flag, detail: orNull(text) })),
});
export const clusterShape = page<ClusterMember, { id: string }>(record<ClusterMember>({ id: text, address: text, state: text, version: text }), { id: text });
export const membersShape = page<Member>(
	record<Member>({
		id: text,
		failure_domain: orNull(text),
		capabilities: orNull(list(text)),
		incarnation: orNull(text),
		path_class: orNull(text),
		vote: text,
		reachable: flag,
		state: text,
		absent_for_ms: orNull(number),
	}),
);
export const peersShape = page<Peer, { path_class: string | null }>(
	record<Peer>({
		id: text,
		direct: flag,
		inbound_capable: flag,
		lanes: record<Peer["lanes"]>({ control: orNull(text), data: orNull(text) }),
		rtt_ms: orNull(number),
	}),
	{ path_class: orNull(text) },
);
export const partitionShape = record<Partition>({
	reading: text,
	majority: flag,
	members: number,
	voting: number,
	reachable: number,
	unreachable: list(text),
	departed: list(text),
	draining: list(text),
	read_unix_ms: number,
});
export const clockShape = record<Clock>({
	issuing: flag,
	out_of_bounds: flag,
	why: orNull(text),
	wall_unix_ms: number,
	offset_bound_ms: number,
	max_ahead_ms: number,
	offsets: list(record<Offset>({ id: text, offset_ms: number })),
	not_merged: number,
	overflows: number,
	raises_off_loop: number,
});

// One answer, read through the client and then by its shape; a wrong shape fails naming the path.
export async function readAs<T>(api: ApiClient, path: string, shape: Read<T>, signal?: AbortSignal): Promise<T> {
	const value = await api.read<unknown>(path, signal);
	try {
		return shape(value, "");
	} catch (e) {
		if (e instanceof ShapeError) throw new ShapeError(`${path} answered in another shape: ${e.message}`);
		throw e;
	}
}

// A list's page by its cursor, `limit` at a time.
export function paged(path: string, cursor: string | undefined, query: ListQuery = noQuery, limit = 50): string {
	const asked = listParams(query);
	return `${path}?limit=${limit}${cursor === undefined ? "" : `&cursor=${encodeURIComponent(cursor)}`}${asked ? `&${asked}` : ""}`;
}

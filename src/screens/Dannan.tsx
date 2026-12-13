//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

/** @jsxRuntime automatic */

// The Dannan screens of a service on Dannan: its members, its peers, its partition and its clock, each
// the reading of the node that answered (tir-admin's docs/components.md).

import { useState } from "react";
import type { RouteObject } from "react-router";

import { DataTable, type Column } from "../components/DataTable";
import { StatusPill, type Tone } from "../components/StatusPill";
import { useApi } from "../hooks/useApi";
import { useReading } from "../hooks/useReading";
import type { ApiClient } from "../lib/api";
import { duration, offset, whenMs } from "../lib/format";
import type { ListQuery } from "../lib/listQuery";
import type { Section } from "../lib/sections";
import {
	clockShape,
	membersShape,
	nodeShape,
	paged,
	partitionShape,
	peersShape,
	readAs,
	type Clock,
	type Member,
	type Offset,
	type Partition,
	type Peer,
} from "../lib/shapes";
import { Copyable, Heading, readScopes, Shown, yesNo, type Copy } from "./Reading";

const MEMBER_TONES: Record<string, Tone> = { present: "good", draining: "warn", silent: "bad", departed: "unknown" };
// A member's states, in the order Dannan's contract lists them.
const MEMBER_STATES = ["silent", "draining", "departed", "present"];
const LANE_TONES: Record<string, Tone> = { none: "bad", relayed: "warn", ordinary: "good", punched: "good" };
const PARTITION_TONES: Record<string, Tone> = { whole: "good", majority: "warn", minority: "bad", leaving: "unknown" };
const CLOCK_TONES: Record<string, Tone> = { issuing: "good", silent: "bad" };

const byId = (a: { id: string }, b: { id: string }) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

export function PartitionPill({ partition }: { partition: Partition }) {
	return <StatusPill state={partition.reading} tones={PARTITION_TONES} />;
}

export function ClockPill({ clock }: { clock: Clock }) {
	return <StatusPill state={clock.issuing ? "issuing" : "silent"} tones={CLOCK_TONES} label={clock.issuing ? "Issues timestamps" : "Issues no timestamps"} />;
}

// What a screen reads: its own route and the node that answered, both afresh on "Read again".
function useScreen<T>(load: (api: ApiClient, cursor: string | undefined, query: ListQuery, signal: AbortSignal) => Promise<T>, initial: Partial<ListQuery> = {}) {
	const api = useApi();
	const [round, setRound] = useState(0);
	const node = useReading(() => readAs(api, "/api/v1/node", nodeShape), [api, round]);
	const main = useReading((cursor, query, signal) => load(api, cursor, query, signal), [api, round], initial);
	return { main, node: node.reading.state === "read" ? node.reading.value.id : undefined, again: () => setRound(round + 1) };
}

function Whose({ node }: { node: string | undefined }) {
	return <p className="muted">{node ? `The reading of ${node}, the node that answered, not the cluster's.` : "The reading of the node that answered, not the cluster's."}</p>;
}

function Members({ service, copy }: { service: string; copy?: Copy | undefined }) {
	// Dannan's own order, asked for in so many words: the silent first, then by id.
	const { main, node, again } = useScreen((api, cursor, query, signal) => readAs(api, paged("/api/v1/dannan/members", cursor, query), membersShape, signal), {
		sort: ["state", "id"],
	});
	const state = main.query.filter["state"];
	const columns: Column<Member>[] = [
		{ key: "id", label: "Id", render: m => <Copyable text={m.id} copy={copy} />, sortable: true },
		{ key: "state", label: "State", render: m => <StatusPill state={m.state} tones={MEMBER_TONES} />, sortable: true },
		{ key: "vote", label: "Vote", sortable: true },
		{ key: "reachable", label: "Reachable", render: m => yesNo(m.reachable), sortable: true },
		{ key: "absent", label: "Absent for", render: m => (m.absent_for_ms === null || m.reachable ? "" : duration(m.absent_for_ms)), sortable: "absent_for_ms" },
		{ key: "path_class", label: "Path class", sortable: true },
		{ key: "failure_domain", label: "Failure domain", sortable: true },
		{
			key: "capabilities",
			label: "Capabilities",
			render: m => (
				<span className="chips">
					{(m.capabilities ?? []).map(c => (
						<span className="pill" key={c}>
							{c}
						</span>
					))}
				</span>
			),
		},
		{ key: "incarnation", label: "Incarnation", render: m => <span className="mono">{m.incarnation ?? ""}</span>, sortable: true },
	];
	return (
		<div className="page">
			<Heading title="Members" again={again} />
			<Whose node={node} />
			<section className="panel">
				<select className="table-filter" aria-label="State" value={typeof state === "string" ? state : ""} onChange={e => main.filterBy(e.target.value ? { state: e.target.value } : {})}>
					<option value="">Any state</option>
					{MEMBER_STATES.map(s => (
						<option key={s} value={s}>
							{s}
						</option>
					))}
				</select>
				<Shown reading={main.reading} what="the members" scope={readScopes(service)} again={main.again}>
					{page => (
						<DataTable
							label="Members"
							columns={columns}
							rows={page.items}
							rowKey={m => m.id}
							paging={main.paging(page.next)}
							ordering={main.ordering}
							searching={main.searching}
							busy={main.busy}
							empty="No members"
						/>
					)}
				</Shown>
			</section>
		</div>
	);
}

function Lane({ lane }: { lane: string | null }) {
	return <StatusPill state={lane ?? "none"} tones={LANE_TONES} label={lane ?? "no route"} />;
}

function Peers({ service, copy }: { service: string; copy?: Copy | undefined }) {
	const { main, node, again } = useScreen((api, cursor, query, signal) => readAs(api, paged("/api/v1/dannan/peers", cursor, query), peersShape, signal));
	const columns: Column<Peer>[] = [
		{ key: "id", label: "Id", render: p => <Copyable text={p.id} copy={copy} />, sortable: true },
		{ key: "direct", label: "Direct", render: p => yesNo(p.direct), sortable: true },
		{ key: "inbound", label: "Inbound capable", render: p => yesNo(p.inbound_capable), sortable: "inbound_capable" },
		{ key: "control", label: "Control lane", render: p => <Lane lane={p.lanes.control} /> },
		{ key: "data", label: "Data lane", render: p => <Lane lane={p.lanes.data} /> },
		{ key: "rtt", label: "Round trip", render: p => (p.rtt_ms === null ? "" : `${p.rtt_ms} ms`), sortable: "rtt_ms" },
	];
	return (
		<div className="page">
			<Heading title="Peers" again={again} />
			<Whose node={node} />
			<section className="panel">
				<Shown reading={main.reading} what="the peers" scope={readScopes(service)} again={main.again}>
					{page => (
						<>
							<p>
								This node's path class: <span className="mono">{page.path_class ?? "unknown"}</span>
							</p>
							<DataTable label="Peers" columns={columns} rows={page.items} rowKey={p => p.id} paging={main.paging(page.next)} ordering={main.ordering} searching={main.searching} busy={main.busy} empty="No peers" />
						</>
					)}
				</Shown>
			</section>
		</div>
	);
}

function Ids({ label, ids, copy }: { label: string; ids: string[]; copy?: Copy | undefined }) {
	if (ids.length === 0) return null;
	return (
		<section className="panel" aria-label={label}>
			<h3>{label}</h3>
			<div className="chips">
				{ids.map(id => (
					<Copyable key={id} text={id} copy={copy} />
				))}
			</div>
		</section>
	);
}

function Counts({ label, counts }: { label?: string; counts: [string, string][] }) {
	return (
		<section className="panel" aria-label={label}>
			{label && <h3>{label}</h3>}
			<dl className="details">
				{counts.map(([name, value]) => (
					<div className="detail" key={name}>
						<dt>{name}</dt>
						<dd>{value}</dd>
					</div>
				))}
			</dl>
		</section>
	);
}

function PartitionScreen({ service, copy }: { service: string; copy?: Copy | undefined }) {
	const { main, node, again } = useScreen(api => readAs(api, "/api/v1/dannan/partition", partitionShape));
	return (
		<div className="page">
			<Heading title="Partition" again={again} />
			<Whose node={node} />
			<Shown reading={main.reading} what="the partition" scope={readScopes(service)} again={main.again}>
				{p => (
					<>
						<section className="panel">
							<div className="reading-large">
								<PartitionPill partition={p} />
							</div>
							<p>{p.majority ? "This node may act for the cluster" : "This node acts for nobody"}</p>
						</section>
						<Counts
							counts={[
								["Members", String(p.members)],
								["Voting", String(p.voting)],
								["Reachable", `${p.reachable} of ${p.voting}`],
								["Read at", whenMs(p.read_unix_ms)],
							]}
						/>
						<Ids label="Unreachable" ids={p.unreachable} copy={copy} />
						<Ids label="Departed" ids={p.departed} copy={copy} />
						<Ids label="Draining" ids={p.draining} copy={copy} />
					</>
				)}
			</Shown>
		</div>
	);
}

// Why a node issues no timestamps, in words, with its bound.
function why(clock: Clock): string | null {
	if (clock.why === "out_of_bounds") return `its clock is more than ${clock.offset_bound_ms} ms from most of the cluster's`;
	if (clock.why === "ahead") return `its last timestamp is more than ${clock.max_ahead_ms} ms ahead of its clock`;
	return clock.why;
}

function ClockScreen({ service, copy }: { service: string; copy?: Copy | undefined }) {
	const { main, node, again } = useScreen(api => readAs(api, "/api/v1/dannan/clock", clockShape));
	return (
		<div className="page">
			<Heading title="Clock" again={again} />
			<Whose node={node} />
			<Shown reading={main.reading} what="the clock" scope={readScopes(service)} again={main.again}>
				{c => {
					const columns: Column<Offset>[] = [
						{ key: "id", label: "Id", render: o => <Copyable text={o.id} copy={copy} /> },
						{ key: "offset", label: "Offset", render: o => <span className={Math.abs(o.offset_ms) > c.offset_bound_ms ? "tone bad" : "tone"}>{offset(o.offset_ms)}</span> },
					];
					const reason = c.issuing ? null : why(c);
					return (
						<>
							<section className="panel">
								<div className="reading-large">
									<ClockPill clock={c} />
								</div>
								{reason && <p>{reason}</p>}
								<DataTable label="Offsets" columns={columns} rows={[...c.offsets].sort((a, b) => Math.abs(b.offset_ms) - Math.abs(a.offset_ms) || byId(a, b))} rowKey={o => o.id} empty="No offsets measured yet" />
							</section>
							<Counts
								label="Counters"
								counts={[
									["Not merged", String(c.not_merged)],
									["Overflows", String(c.overflows)],
									["Raises off loop", String(c.raises_off_loop)],
								]}
							/>
						</>
					);
				}}
			</Shown>
		</div>
	);
}

// The four screens, as routes for the plugin's own router; `copy` (copyText, in a browser) puts a
// copy button by each id.
export function dannanRoutes(service: string, { copy }: { copy?: Copy } = {}): RouteObject[] {
	return [
		{ path: "dannan/members", element: <Members service={service} copy={copy} /> },
		{ path: "dannan/peers", element: <Peers service={service} copy={copy} /> },
		{ path: "dannan/partition", element: <PartitionScreen service={service} copy={copy} /> },
		{ path: "dannan/clock", element: <ClockScreen service={service} copy={copy} /> },
	];
}

// Their sections, shown to a person who may read the service: by its read scope or its admin scope.
export function dannanSections(service: string): Section[] {
	const scope = readScopes(service);
	return [
		{ to: "dannan/members", label: "Members", scope },
		{ to: "dannan/peers", label: "Peers", scope },
		{ to: "dannan/partition", label: "Partition", scope },
		{ to: "dannan/clock", label: "Clock", scope },
	];
}

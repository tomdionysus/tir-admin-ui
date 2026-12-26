//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

/** @jsxRuntime automatic */

// The first screen of every plugin: who you are, the node that answered and its cluster, each read
// at once and drawn as it arrives, each failing alone; and with `dannan`, the partition and the clock
// (tir-admin's docs/components.md).

import { useState } from "react";
import { Link } from "react-router";

import { DataTable, type Column } from "../components/DataTable";
import { DetailPanel } from "../components/DetailPanel";
import { StatusPill, type Tone } from "../components/StatusPill";
import { useApi } from "../hooks/useApi";
import { useReading } from "../hooks/useReading";
import { duration } from "../lib/format";
import { clockShape, clusterShape, nodeShape, paged, partitionShape, readAs, whoamiShape, type ClusterMember } from "../lib/shapes";
import { ClockPill, PartitionPill } from "./Dannan";
import { Copyable, Heading, readScopes, Shown, type Copy } from "./Reading";

const CLUSTER_TONES: Record<string, Tone> = { up: "good", leaving: "warn", down: "bad", joining: "unknown" };
const CHECK_TONES: Record<string, Tone> = { ok: "good", failing: "bad" };

function DannanPanel({ scope, round }: { scope: string[]; round: number }) {
	const api = useApi();
	const partition = useReading(() => readAs(api, "/api/v1/dannan/partition", partitionShape), [api, round]);
	const clock = useReading(() => readAs(api, "/api/v1/dannan/clock", clockShape), [api, round]);
	return (
		<section className="panel" aria-label="Dannan">
			<h3>Dannan</h3>
			<dl className="details">
				<div className="detail">
					<dt>
						<Link to="dannan/partition">Partition</Link>
					</dt>
					<dd>
						<Shown reading={partition.reading} what="the partition" scope={scope} again={partition.again}>
							{p => <PartitionPill partition={p} />}
						</Shown>
					</dd>
				</div>
				<div className="detail">
					<dt>
						<Link to="dannan/clock">Clock</Link>
					</dt>
					<dd>
						<Shown reading={clock.reading} what="the clock" scope={scope} again={clock.again}>
							{c => <ClockPill clock={c} />}
						</Shown>
					</dd>
				</div>
			</dl>
		</section>
	);
}

export function Overview({ service, copy, dannan = false }: { service: string; copy?: Copy; dannan?: boolean }) {
	const api = useApi();
	const scope = readScopes(service);
	const [round, setRound] = useState(0);
	const you = useReading(() => readAs(api, "/api/v1/whoami", whoamiShape), [api, round]);
	const node = useReading(() => readAs(api, "/api/v1/node", nodeShape), [api, round]);
	const cluster = useReading(cursor => readAs(api, paged("/api/v1/cluster", cursor), clusterShape), [api, round]);
	const here = node.reading.state === "read" ? node.reading.value.id : undefined;

	const columns: Column<ClusterMember>[] = [
		{
			key: "id",
			label: "Id",
			render: m => (
				<>
					<Copyable text={m.id} copy={copy} />
					{m.id === here && <span className="muted"> this node</span>}
				</>
			),
		},
		{ key: "address", label: "Address", render: m => <Copyable text={m.address} copy={copy} /> },
		{ key: "state", label: "State", render: m => <StatusPill state={m.state} tones={CLUSTER_TONES} /> },
		{ key: "version", label: "Version" },
	];

	return (
		<div className="page">
			<Heading title="Overview" again={() => setRound(round + 1)} />
			<section className="panel" aria-label="You">
				<h3>You</h3>
				<Shown reading={you.reading} what="who you are" scope={scope} again={you.again}>
					{w => (
						<>
							<p className="you-name">{w.name ?? w.subject}</p>
							{w.name != null && <p className="muted mono">{w.subject}</p>}
							<div className="chips">
								{w.scopes.map(s => (
									<span className="pill" key={s}>
										{s}
									</span>
								))}
							</div>
						</>
					)}
				</Shown>
			</section>
			<section className="panel" aria-label="This node">
				<h3>This node</h3>
				<Shown reading={node.reading} what="this node" scope={scope} again={node.again}>
					{n => (
						<>
							<DetailPanel
								details={[
									{ label: "Id", value: n.id, mono: true, copy: n.id },
									{ label: "Version", value: n.version },
									{ label: "Up for", value: duration(n.uptime_s * 1000) },
								]}
								{...(copy && { onCopy: copy })}
							/>
							<ul className="checks">
								{n.checks.map(check => (
									<li key={check.name}>
										<StatusPill state={check.ok ? "ok" : "failing"} tones={CHECK_TONES} label={check.name} />
										{check.detail !== null && <span className="muted">{check.detail}</span>}
									</li>
								))}
							</ul>
						</>
					)}
				</Shown>
			</section>
			<section className="panel" aria-label="The cluster">
				<h3>The cluster</h3>
				<Shown reading={cluster.reading} what="the cluster" scope={scope} again={cluster.again}>
					{c => (
						<>
							<p>
								Cluster <span className="mono">{c.id}</span>
							</p>
							<DataTable label="Members" columns={columns} rows={c.items} rowKey={m => m.id} paging={cluster.paging(c.next)} empty="No members" />
						</>
					)}
				</Shown>
			</section>
			{dannan && <DannanPanel scope={scope} round={round} />}
		</div>
	);
}

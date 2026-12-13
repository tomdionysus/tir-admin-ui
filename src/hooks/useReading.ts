//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { useCallback, useEffect, useRef, useState } from "react";

import type { Ordering, Paging, Searching } from "../components/DataTable";
import { ApiError, errorOf } from "../lib/api";
import { noQuery, type FieldFilter, type ListQuery } from "../lib/listQuery";

// Where a reading is: under way, read, refused for want of a scope (a 403), or failed for any other
// reason, a 401 included, as the client has already told the host of that.
export type Reading<T> = { state: "reading" } | { state: "read"; value: T } | { state: "refused" } | { state: "failed"; message: string };

// One thing read for a shared screen, by the cursor of the page shown when it is a list. `again`
// reads afresh, keeping nothing from before; a change of `deps` does the same. Only the answer to the
// last question counts, and load's signal ends the one it replaces. A list is ordered, filtered and
// searched by the service, by the query load is given (initial first); ordering, searching and
// filterBy ask for another, from the first page. Another page or query keeps what was read in view,
// `busy`, until it is answered.
export function useReading<T>(
	load: (cursor: string | undefined, query: ListQuery, signal: AbortSignal) => Promise<T>,
	deps: unknown[] = [],
	initial: Partial<ListQuery> = {},
) {
	const [reading, setReading] = useState<Reading<T>>({ state: "reading" });
	const [query, setQuery] = useState<ListQuery>(() => ({ ...noQuery, ...initial }));
	const [cursors, setCursors] = useState<(string | undefined)[]>([undefined]);
	const cursor = cursors[cursors.length - 1];
	const asked = useRef(0);
	const [busy, setBusy] = useState(false);
	// The read under way, ended when another replaces it.
	const under = useRef<AbortController | undefined>(undefined);
	// Whether the next read is of another page or query, which keeps what was read in view.
	const keeping = useRef(false);

	const read = useCallback(
		async (keep: boolean) => {
			const mine = ++asked.current;
			under.current?.abort();
			const stop = new AbortController();
			under.current = stop;
			setReading(shown => (keep && shown.state === "read" ? shown : { state: "reading" }));
			setBusy(true);
			try {
				const value = await load(cursor, query, stop.signal);
				if (mine !== asked.current) return;
				setReading({ state: "read", value });
				setBusy(false);
			} catch (e) {
				if (mine !== asked.current) return;
				setReading(e instanceof ApiError && e.status === 403 ? { state: "refused" } : { state: "failed", message: errorOf(e) });
				setBusy(false);
			}
		},
		[cursor, query, ...deps],
	);

	useEffect(() => {
		const keep = keeping.current;
		keeping.current = false;
		read(keep);
	}, [read]);
	useEffect(() => () => under.current?.abort(), []);

	const again = useCallback(() => read(false), [read]);

	// Another page or query: what was read stays in view until it is answered.
	const move = (to: (string | undefined)[], change?: Partial<ListQuery>) => {
		keeping.current = true;
		if (change) setQuery(asked => ({ ...asked, ...change }));
		setCursors(to);
	};

	// The paging of a list whose page shown says which comes after it.
	const paging = (next: string | null): Paging => ({
		hasPrevious: cursors.length > 1,
		hasNext: next !== null,
		previous: () => move(cursors.slice(0, -1)),
		next: () => {
			if (next !== null) move([...cursors, next]);
		},
		number: cursors.length,
	});

	const ordering: Ordering = { sort: query.sort, sortBy: sort => move([undefined], { sort }) };
	const searching: Searching = { q: query.q, search: q => move([undefined], { q }) };
	const filterBy = (filter: Record<string, FieldFilter>) => move([undefined], { filter });

	return { reading, busy, again, paging, query, ordering, searching, filterBy };
}

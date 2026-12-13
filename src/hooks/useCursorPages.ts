//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { useCallback, useEffect, useRef, useState } from "react";

import { errorOf } from "../lib/api";
import { noQuery, type FieldFilter, type ListQuery } from "../lib/listQuery";

// One page of a list the service hands out by an opaque cursor: the items, and the cursor of the
// page after, or none at the end.
export type Page<T> = { items: T[]; next: string | null };

// A list read a page at a time by the service's cursor (Lir's topics, Mimir's keys): the page shown,
// forward by the cursor the service gave, back by the cursors already seen. reload() reads the page
// shown again, after a change. The service orders, filters and searches the whole list by the query
// load is given (listParams writes it), with a signal that ends a read no longer wanted; the page
// shown stays, busy, while another is read. A change of the query starts again from the first page, and
// ordering and searching hand it to a DataTable. initial is the query first asked, a service's own
// order by default.
export function useCursorPages<T>(
	load: (cursor: string | undefined, query: ListQuery, signal: AbortSignal) => Promise<Page<T>>,
	deps: unknown[] = [],
	initial: Partial<ListQuery> = {},
) {
	const [query, setQuery] = useState<ListQuery>(() => ({ ...noQuery, ...initial }));
	// The cursor of each page so far, the first undefined; the last is the page shown.
	const [cursors, setCursors] = useState<(string | undefined)[]>([undefined]);
	const [page, setPage] = useState<Page<T> | undefined>(undefined);
	const [error, setError] = useState<string | undefined>(undefined);
	const cursor = cursors[cursors.length - 1];
	// How many times it has been asked: only the answer to the last one counts, whichever comes first.
	const asked = useRef(0);
	// The read under way, ended when another replaces it: its answer would not be shown.
	const reading = useRef<AbortController | undefined>(undefined);
	const [busy, setBusy] = useState(false);

	const reload = useCallback(async () => {
		const mine = ++asked.current;
		reading.current?.abort();
		const stop = new AbortController();
		reading.current = stop;
		setBusy(true);
		try {
			const read = await load(cursor, query, stop.signal);
			if (mine !== asked.current) return;
			setPage(read);
			setError(undefined);
			setBusy(false);
		} catch (e) {
			if (mine !== asked.current) return;
			setError(errorOf(e));
			setBusy(false);
		}
	}, [cursor, query, ...deps]);

	useEffect(() => {
		reload();
	}, [reload]);
	useEffect(() => () => reading.current?.abort(), []);

	// A change of what is listed (a filter the service applies, say) starts again from the first page.
	useEffect(() => setCursors([undefined]), deps);

	const ask = (change: Partial<ListQuery>) => {
		setQuery(asked => ({ ...asked, ...change }));
		setCursors([undefined]);
	};

	const next = () => {
		if (page?.next) setCursors([...cursors, page.next]);
	};
	const previous = () => {
		if (cursors.length > 1) setCursors(cursors.slice(0, -1));
	};

	return {
		items: page?.items,
		error,
		// The page shown stays while another is read.
		busy,
		reload,
		next,
		previous,
		hasNext: Boolean(page?.next),
		hasPrevious: cursors.length > 1,
		// Which page is shown, from 1.
		number: cursors.length,
		query,
		ordering: { sort: query.sort, sortBy: (sort: string[]) => ask({ sort }) },
		searching: { q: query.q, search: (q: string) => ask({ q }) },
		filterBy: (filter: Record<string, FieldFilter>) => ask({ filter }),
	};
}

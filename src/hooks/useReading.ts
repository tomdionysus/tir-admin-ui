//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { useCallback, useEffect, useRef, useState } from "react";

import type { Ordering, Paging } from "../components/DataTable";
import { ApiError, errorOf } from "../lib/api";
import { noQuery, type ListQuery } from "../lib/listQuery";

// Where a reading is: under way, read, refused for want of a scope (a 403), or failed for any other
// reason, a 401 included, as the client has already told the host of that.
export type Reading<T> = { state: "reading" } | { state: "read"; value: T } | { state: "refused" } | { state: "failed"; message: string };

// One thing read for a shared screen, by the cursor of the page shown when it is a list. `again`
// reads afresh, keeping nothing from before; a change of `deps` does the same. Only the answer to the
// last question counts. A list is ordered by the service, by the query load is given (initial first);
// ordering asks for another, from the first page.
export function useReading<T>(load: (cursor: string | undefined, query: ListQuery) => Promise<T>, deps: unknown[] = [], initial: Partial<ListQuery> = {}) {
	const [reading, setReading] = useState<Reading<T>>({ state: "reading" });
	const [query, setQuery] = useState<ListQuery>(() => ({ ...noQuery, ...initial }));
	const [cursors, setCursors] = useState<(string | undefined)[]>([undefined]);
	const cursor = cursors[cursors.length - 1];
	const asked = useRef(0);

	const again = useCallback(async () => {
		const mine = ++asked.current;
		setReading({ state: "reading" });
		try {
			const value = await load(cursor, query);
			if (mine === asked.current) setReading({ state: "read", value });
		} catch (e) {
			if (mine !== asked.current) return;
			setReading(e instanceof ApiError && e.status === 403 ? { state: "refused" } : { state: "failed", message: errorOf(e) });
		}
	}, [cursor, query, ...deps]);

	useEffect(() => {
		again();
	}, [again]);

	// The paging of a list whose page shown says which comes after it.
	const paging = (next: string | null): Paging => ({
		hasPrevious: cursors.length > 1,
		hasNext: next !== null,
		previous: () => setCursors(cursors.slice(0, -1)),
		next: () => {
			if (next !== null) setCursors([...cursors, next]);
		},
		number: cursors.length,
	});

	const ordering: Ordering = {
		sort: query.sort,
		sortBy: sort => {
			setQuery(asked => ({ ...asked, sort }));
			setCursors([undefined]);
		},
	};

	return { reading, again, paging, ordering };
}

//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

/** @jsxRuntime automatic */

import { Fragment, useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";

import { useTimer } from "../hooks/useTimer";

export type Column<Row> = {
	key: string;
	label: string;
	// The cell; the row's field of the column's key by default.
	render?: (row: Row) => ReactNode;
	// What the column sorts the page shown by; none: the column does not sort the page.
	sortBy?: (row: Row) => string | number;
	// The service sorts the whole list by this column (with ordering): true for the field of the
	// column's key, or the field's name.
	sortable?: true | string;
};

export type Paging = {
	hasPrevious: boolean;
	hasNext: boolean;
	previous: () => void;
	next: () => void;
	// Which page is shown, from 1.
	number?: number;
};

// The service's order of the whole list (useCursorPages' ordering): the fields, each with a leading
// "-" for descending, and how to ask for another.
export type Ordering = { sort: string[]; sortBy: (sort: string[]) => void };

// The service's search of the whole list (useCursorPages' searching): the text, and how to ask for
// another.
export type Searching = { q: string; search: (q: string) => void };

// Rows of records: sortable by any column that says how, filtered by what the person types (over the
// text the service says a row is found by), and paged by the service, by cursor (useCursorPages) or
// by page. Sorting and filtering are of the page shown, unless the service does them over the whole
// list: given ordering, a column the service sorts by asks it, and given searching, the box asks the
// service after a pause in typing (with a TimerContext; at once without); the rows are then shown as
// served, and `busy` marks them while the service reads another page or query.
export function DataTable<Row>({
	columns,
	rows,
	rowKey,
	filterText,
	onRowClick,
	expanded,
	paging,
	ordering,
	searching,
	busy,
	pause = 300,
	empty = "Nothing here yet",
	label,
}: {
	columns: Column<Row>[];
	rows: Row[] | undefined;
	rowKey: (row: Row) => string;
	// The text a row is found by; none: no filter box.
	filterText?: (row: Row) => string;
	onRowClick?: (row: Row) => void;
	// What is open under a row, or nothing for a row that is closed. Which rows are open is the screen's
	// to keep.
	expanded?: (row: Row) => ReactNode;
	paging?: Paging;
	ordering?: Ordering;
	searching?: Searching;
	// The rows shown are being read again, by another page or query.
	busy?: boolean;
	// How long the box waits after the last key before it asks the service, in milliseconds.
	pause?: number;
	empty?: string;
	label?: string;
}) {
	const [filter, setFilter] = useState(searching?.q ?? "");
	const timer = useTimer();
	// The search waiting for a pause in typing, to be called off.
	const waiting = useRef<() => void>(() => {});
	useEffect(() => () => waiting.current(), []);
	const find = (text: string) => {
		setFilter(text);
		if (!searching) return;
		waiting.current();
		if (timer) waiting.current = timer.after(pause, () => searching.search(text));
		else searching.search(text);
	};
	const [sort, setSort] = useState<{ key: string; descending: boolean } | undefined>(undefined);

	const shown = useMemo(() => {
		let out = rows ?? [];
		if (filterText && filter && !searching) {
			const wanted = filter.toLowerCase();
			out = out.filter(row => filterText(row).toLowerCase().includes(wanted));
		}
		const by = !ordering && sort && columns.find(column => column.key === sort.key)?.sortBy;
		if (by && sort) {
			out = [...out].sort((a, b) => {
				const x = by(a);
				const y = by(b);
				const order = x < y ? -1 : x > y ? 1 : 0;
				return sort.descending ? -order : order;
			});
		}
		return out;
	}, [rows, filter, filterText, sort, columns, ordering, searching]);

	// What makes a row open: a click on it, or Enter while the row itself has the focus. A link, a button
	// or a field in the row keeps its own clicks and keys.
	const opening = (row: Row, open: (row: Row) => void) => ({
		className: "link",
		tabIndex: 0,
		onClick: (e: MouseEvent) => {
			if (!(e.target as Element).closest("a, button, input, select, textarea, label")) open(row);
		},
		onKeyDown: (e: KeyboardEvent) => {
			if (e.key === "Enter" && e.target === e.currentTarget) open(row);
		},
	});

	// The field the service sorts a column by, or none.
	const served = (column: Column<Row>) => (ordering && column.sortable ? (column.sortable === true ? column.key : column.sortable) : undefined);
	const sortOn = (column: Column<Row>) => {
		const field = served(column);
		if (ordering && field) ordering.sortBy([ordering.sort[0] === field ? `-${field}` : field]);
		else setSort(sort?.key === column.key ? { key: column.key, descending: !sort.descending } : { key: column.key, descending: false });
	};
	const order = (column: Column<Row>): "ascending" | "descending" | undefined => {
		const field = served(column);
		if (ordering) return !field ? undefined : ordering.sort[0] === field ? "ascending" : ordering.sort[0] === `-${field}` ? "descending" : undefined;
		return sort?.key === column.key ? (sort.descending ? "descending" : "ascending") : undefined;
	};

	return (
		<div className="data-table-frame">
			{(filterText || searching) && (
				<input
					className="table-filter"
					placeholder="Find"
					value={filter}
					onChange={e => find(e.target.value)}
					aria-label={`Find in ${label ?? "the table"}`}
				/>
			)}
			<table className="data-table" aria-label={label} aria-busy={busy}>
				<thead>
					<tr>
						{columns.map(column => (
							<th key={column.key} aria-sort={order(column)}>
								{(ordering ? served(column) : column.sortBy) ? (
									<button type="button" className="sort" onClick={() => sortOn(column)}>
										{column.label}
									</button>
								) : (
									column.label
								)}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{shown.map(row => {
						const under = expanded?.(row);
						return (
							<Fragment key={rowKey(row)}>
								<tr aria-expanded={expanded && Boolean(under)} {...(onRowClick && opening(row, onRowClick))}>
									{columns.map(column => (
										<td key={column.key}>{column.render ? column.render(row) : String((row as Record<string, unknown>)[column.key] ?? "")}</td>
									))}
								</tr>
								{under && (
									<tr className="expanded">
										<td colSpan={columns.length}>{under}</td>
									</tr>
								)}
							</Fragment>
						);
					})}
					{rows !== undefined && shown.length === 0 && (
						<tr>
							<td colSpan={columns.length} className="muted">
								{empty}
							</td>
						</tr>
					)}
				</tbody>
			</table>
			{paging && (paging.hasPrevious || paging.hasNext) && (
				<div className="form-actions table-paging">
					<button type="button" className="btn" disabled={!paging.hasPrevious} onClick={paging.previous}>
						Previous
					</button>
					{paging.number !== undefined && <span className="muted">Page {paging.number}</span>}
					<button type="button" className="btn" disabled={!paging.hasNext} onClick={paging.next}>
						Next
					</button>
				</div>
			)}
		</div>
	);
}

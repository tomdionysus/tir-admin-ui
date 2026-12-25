//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

/** @jsxRuntime automatic */

import type { ReactNode } from "react";

// Text kept as written: a log, a query, a key and its value. Long lines scroll sideways unless `wrap`;
// a tall one scrolls within its own height.
export function Preformatted({ children, wrap = false, label }: { children: string; wrap?: boolean; label?: string }) {
	return (
		<pre className={wrap ? "preformatted wrap" : "preformatted"} aria-label={label} tabIndex={0}>
			{children}
		</pre>
	);
}

export type Field = {
	label: string;
	value: ReactNode;
	// Drawn beside the value: a pill, a copy button.
	beside?: ReactNode;
	mono?: boolean;
};

const valueClass = (field: Field) => (field.mono ? "mono" : undefined);

// A record's fields, a label over each value, in a grid as wide as it is given: the body of a panel or
// of a row opened in place.
export function Details({ fields }: { fields: Field[] }) {
	return (
		<dl className="details">
			{fields.map(field => (
				<div className="detail" key={field.label}>
					<dt>{field.label}</dt>
					<dd className={valueClass(field)}>
						{field.value}
						{field.beside}
					</dd>
				</div>
			))}
		</dl>
	);
}

// A record's fields small enough for a table's cell: each label beside its value, one to a line.
export function Fields({ fields }: { fields: Field[] }) {
	return (
		<dl className="fields">
			{fields.map(field => (
				<div key={field.label}>
					<dt>{field.label}</dt>
					<dd className={valueClass(field)}>
						{field.value}
						{field.beside}
					</dd>
				</div>
			))}
		</dl>
	);
}

// Something shown on asking: a raw record under its screen, a group of settings seldom changed. The
// browser's own details element, so the keyboard and a reader know it without code of ours.
export function Disclosure({ summary, open, children }: { summary: ReactNode; open?: boolean; children: ReactNode }) {
	return (
		<details className="disclosure" open={open}>
			<summary>{summary}</summary>
			<div className="disclosure-body">{children}</div>
		</details>
	);
}

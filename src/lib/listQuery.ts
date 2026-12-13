//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// A field's filter: one value or any of several, or a range by comparison.
export type FieldFilter = string | string[] | { gt?: string; gte?: string; lt?: string; lte?: string };

// What a list asks the service for, so that it orders, filters and searches the whole list rather than
// the page shown: the fields to sort by, in order, each with a leading "-" for descending; the filters
// by field; and the text searched for.
export type ListQuery = { sort: string[]; filter: Record<string, FieldFilter>; q: string };

export const noQuery: ListQuery = { sort: [], filter: {}, q: "" };

// The query string a Tir stack service's list takes (tir-admin's admin-api.md, "Lists"), without the
// "?", and empty for nothing asked: sort=a,-b, filter[f]=v,w, filter[f][gte]=v and q=text.
export function listParams(query: ListQuery): string {
	const params = new URLSearchParams();
	if (query.sort.length > 0) params.set("sort", query.sort.join(","));
	for (const [field, wanted] of Object.entries(query.filter)) {
		if (typeof wanted === "string") params.set(`filter[${field}]`, wanted);
		else if (Array.isArray(wanted)) params.set(`filter[${field}]`, wanted.join(","));
		else for (const [op, value] of Object.entries(wanted)) if (value !== undefined) params.set(`filter[${field}][${op}]`, value);
	}
	if (query.q) params.set("q", query.q);
	return params.toString();
}

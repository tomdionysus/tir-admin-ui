//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// A UI's sections, in the order the bar shows them. `scope` is what a section's screen reads with, or a
// list of scopes any one of which will do (a service's read and admin scopes, say); a section the
// person cannot read is not shown. A section without one is everyone's. A section may hold sections
// of its own, a second level shown under the bar while it is open; one whose own sections are all
// hidden from a person is hidden too, as there is nothing in it for them.
export type Section = { to: string; label: string; scope?: string | string[]; sections?: Section[] };

function readable(section: Section, scopes: string[]): boolean {
	if (section.scope === undefined) return true;
	const any = typeof section.scope === "string" ? [section.scope] : section.scope;
	return any.some(scope => scopes.includes(scope));
}

export function visible(sections: Section[], scopes: string[]): Section[] {
	return sections.flatMap(section => {
		if (!readable(section, scopes)) return [];
		if (section.sections === undefined) return [section];
		const inner = visible(section.sections, scopes);
		return inner.length === 0 ? [] : [{ ...section, sections: inner }];
	});
}

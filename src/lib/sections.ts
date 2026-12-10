//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// A UI's sections, in the order the bar shows them. `scope` is what a section's screen reads with; a
// section the person cannot read is not shown. A section without one is everyone's.
export type Section = { to: string; label: string; scope?: string };

export function visible(sections: Section[], scopes: string[]): Section[] {
	return sections.filter(section => !section.scope || scopes.includes(section.scope));
}

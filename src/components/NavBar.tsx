//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

/** @jsxRuntime automatic */

import { matchPath, NavLink, useLocation } from "react-router";

import { visible, type Section } from "../lib/sections";

function Items({ sections }: { sections: Section[] }) {
	return sections.map(section => (
		<NavLink key={section.to} to={section.to} end={section.to === "/"} className={({ isActive }) => (isActive ? "nav-item active" : "nav-item")}>
			{section.label}
		</NavLink>
	));
}

// The sections the person may read: those without a scope, and each other one a person whose
// scopes let them read it.
export function NavBar({ sections, scopes }: { sections: Section[]; scopes: string[] }) {
	return (
		<nav className="navbar">
			<Items sections={visible(sections, scopes)} />
		</nav>
	);
}

// The second level: the sections of whichever first-level section is open, or nothing.
export function SubNavBar({ sections, scopes }: { sections: Section[]; scopes: string[] }) {
	const { pathname } = useLocation();
	const open = visible(sections, scopes).find(section => section.sections && matchPath({ path: section.to, end: false }, pathname));
	if (!open?.sections) return null;
	return (
		<nav className="navbar sub" aria-label={open.label}>
			<Items sections={open.sections} />
		</nav>
	);
}

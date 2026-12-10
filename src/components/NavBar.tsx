//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

/** @jsxRuntime automatic */

import { NavLink } from "react-router";

import { visible, type Section } from "../lib/sections";


// The sections the person may read: those without a scope, and each other one a person whose
// scopes let them read it.
export function NavBar({ sections, scopes }: { sections: Section[]; scopes: string[] }) {
	return (
		<nav className="navbar">
			{visible(sections, scopes).map(section => (
				<NavLink key={section.to} to={section.to} end={section.to === "/"} className={({ isActive }) => (isActive ? "nav-item active" : "nav-item")}>
					{section.label}
				</NavLink>
			))}
		</nav>
	);
}

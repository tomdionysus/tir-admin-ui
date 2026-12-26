//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

/** @jsxRuntime automatic */

import type { ReactNode } from "react";

// What a host draws around a plugin, the console and a service's own page alike, so the two cannot
// differ. Nothing here knows a router: a host gives its own links.

// The host's one bar: its name, linking home; where one is (`nav`, links, the current one with
// aria-current); and who is signed on, with the way out. As tall with only the name in it as with
// everything, so it keeps its size from one screen to the next.
export function FrameBar({ name, nav, navLabel = "Services", account }: { name: ReactNode; nav?: ReactNode; navLabel?: string; account?: { name: string; onSignOut: () => void } | undefined }) {
	return (
		<header className="frame-bar">
			<span className="frame-name">{name}</span>
			{nav !== undefined && <nav aria-label={navLabel}>{nav}</nav>}
			{account && (
				<div className="frame-account">
					<span>{account.name}</span>
					<button type="button" className="btn" onClick={account.onSignOut}>
						Sign out
					</button>
				</div>
			)}
		</header>
	);
}

// Under the bar when the sign-on has ended: why, and the way back. The plugin stays as it is below it,
// so what was typed can still be read and copied.
export function FrameEnded({ children, again, againLabel = "Sign on again" }: { children: ReactNode; again: () => void; againLabel?: string }) {
	return (
		<div className="frame-ended" role="alert">
			<span>{children}</span>
			<button type="button" className="btn" onClick={again}>
				{againLabel}
			</button>
		</div>
	);
}

// A page with only a message on it: something is not there or went wrong (`title`), or, with
// `waiting`, a quiet line while the host gets ready.
export function FramePage({ title, message, waiting = false, children }: { title?: string; message?: string; waiting?: boolean; children?: ReactNode }) {
	if (waiting)
		return (
			<p className="frame-page waiting" role="status">
				{message ?? children}
			</p>
		);
	return (
		<section className="frame-page" role="alert">
			{title !== undefined && <h1>{title}</h1>}
			{message !== undefined && <p>{message}</p>}
			{children}
		</section>
	);
}

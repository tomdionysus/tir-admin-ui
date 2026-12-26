//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

/** @jsxRuntime automatic */

import { useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Link } from "react-router";

import { spreadText } from "../components/Messages";
import { NavBar, SubNavBar } from "../components/NavBar";
import { ApiContext } from "../hooks/useApi";
import type { Spread } from "../lib/api";
import type { Section } from "../lib/sections";

// How far the last merged change short of its spread has reached, from the client the root gave,
// whichever call made the change: each plugin makes its own client and the console never sees its
// answers, so the shell every plugin mounts says it, hosted and standalone alike.
function SpreadNotice() {
	const api = useContext(ApiContext);
	const [spread, setSpread] = useState<Spread | undefined>(undefined);
	useEffect(() => api?.watchSpread(setSpread), [api]);
	if (!spread) return null;
	return (
		<div className="notice warn" role="status">
			<span>{spreadText(spread)}</span>
			<button type="button" onClick={() => setSpread(undefined)}>
				Dismiss
			</button>
		</div>
	);
}

// The room the screen keeps for its scrollbar on each side, as `--gutter` on the shell, so the bars
// above it keep to the page's edges: a classic scrollbar (Linux, Windows) takes room an overlay one
// (macOS) does not, and no stylesheet can know which.
function useGutter(shell: RefObject<HTMLDivElement | null>, screen: RefObject<HTMLElement | null>) {
	useLayoutEffect(() => {
		const outer = shell.current;
		const inner = screen.current;
		if (!outer || !inner) return;
		const measure = () => outer.style.setProperty("--gutter", `${(inner.offsetWidth - inner.clientWidth) / 2}px`);
		measure();
		const watch = new ResizeObserver(measure);
		watch.observe(inner);
		return () => watch.disconnect();
	}, [shell, screen]);
}

export type AdminShellProps = {
	// The wordmark, linking home.
	brand: string;
	home?: string;
	sections: Section[];
	scopes: string[];
	// Who is signed in, as a person reads it, and their full name for the tooltip.
	account: { name: string; title?: string };
	// How they are signed in: a label, live (enough) or stale (below what the UI wants), and why.
	status?: { label: string; live: boolean; title?: string };
	// Sign out: a form posted to the service (its action and hidden fields, a CSRF token say), or a
	// callback for a UI that signs out itself.
	signOut?: { action: string; fields?: Record<string, string> } | { onSignOut: () => void };
	// Above every screen: what the person should know, a step-up offer say. It scrolls with the screen.
	notice?: ReactNode;
	// Under the bar on every screen, and never scrolled away: a call in progress, say.
	pinned?: ReactNode;
	footer?: ReactNode;
	// The host the UI is served from, shown in the footer.
	host?: string;
	// In the console: its bar has the wordmark, the account and the way out, so only the sections and
	// the status are drawn here.
	embedded?: boolean;
	children: ReactNode;
};

// The chrome around every screen: the wordmark, the sections the person may read, who is signed
// in and how, and the way out. The T.O.M.S layout, one for every service of the stack.
export function AdminShell({ brand, home = "/", sections, scopes, account, status, signOut, notice, pinned, footer, host, embedded = false, children }: AdminShellProps) {
	// The console's page has its banner already.
	const Bar = embedded ? "div" : "header";
	const shell = useRef<HTMLDivElement>(null);
	const screen = useRef<HTMLElement>(null);
	useGutter(shell, screen);
	return (
		<div ref={shell} className={embedded ? "admin embedded" : "admin"}>
			<Bar className="topbar">
				{!embedded && (
					<Link className="brand" to={home}>
						<h1 className="brand-name">{brand}</h1>
					</Link>
				)}
				<NavBar sections={sections} scopes={scopes} />
				<div className="topbar-right">
					{status && (
						<span className={`status ${status.live ? "live" : "stale"}`} title={status.title ?? "How you signed in"}>
							{status.label}
						</span>
					)}
					{!embedded && (
						<div className="account">
							<span className="account-name" title={account.title ?? account.name}>
								{account.name}
							</span>
							{signOut && "action" in signOut && (
								<form method="post" action={signOut.action}>
									{Object.entries(signOut.fields ?? {}).map(([name, value]) => (
										<input key={name} type="hidden" name={name} value={value} />
									))}
									<button type="submit" className="account-signout">
										Sign out
									</button>
								</form>
							)}
							{signOut && "onSignOut" in signOut && (
								<button type="button" className="account-signout" onClick={signOut.onSignOut}>
									Sign out
								</button>
							)}
						</div>
					)}
				</div>
			</Bar>

			<SubNavBar sections={sections} scopes={scopes} />
			{pinned !== undefined && pinned !== null && <div className="pinned">{pinned}</div>}

			<main ref={screen} className="screen">
				<SpreadNotice />
				{notice}
				{children}
			</main>

			{!embedded && (
				<footer className="bottombar">
					<span className="version">{footer ?? brand}</span>
					<span className="host">{host}</span>
				</footer>
			)}
		</div>
	);
}

//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

/** @jsxRuntime automatic */

import { useState, type ReactNode } from "react";

import type { Reading } from "../hooks/useReading";

// What the shared screens are given to copy with: `copyText`, in a browser.
export type Copy = (text: string) => Promise<void>;

// A reading in its four states: a quiet line while it is read, the answer, the scope it lacks, or
// why it failed with a way to read again.
// The scopes any one of which lets a person read a service: its read scope, and its admin scope, which
// gives read.
export const readScopes = (service: string) => [`${service}:read`, `${service}:admin`];

// What a 403 says a person lacks: "do not include a", "include neither a nor b", "include none of a, b
// and c".
export function refusedText(scope: string[], what: string): string {
	if (scope.length === 1) return `Your scopes do not include ${scope[0]}, which reading ${what} needs.`;
	if (scope.length === 2) return `Your scopes include neither ${scope[0]} nor ${scope[1]}, one of which reading ${what} needs.`;
	return `Your scopes include none of ${scope.slice(0, -1).join(", ")} and ${scope[scope.length - 1]}, one of which reading ${what} needs.`;
}

export function Shown<T>({ reading, what, scope, again, children }: { reading: Reading<T>; what: string; scope: string[]; again: () => void; children: (value: T) => ReactNode }) {
	switch (reading.state) {
		case "reading":
			return <p className="muted">Reading {what}</p>;
		case "refused":
			return <p className="form-error">{refusedText(scope, what)}</p>;
		case "failed":
			return (
				<div className="notice warn" role="alert">
					<span>{reading.message}</span>
					<button type="button" className="btn" onClick={again}>
						Try again
					</button>
				</div>
			);
		case "read":
			return <>{children(reading.value)}</>;
	}
}

// An id or an address, with a button that copies it when there is a way to.
export function Copyable({ text, copy }: { text: string; copy?: Copy | undefined }) {
	const [copied, setCopied] = useState(false);
	const press = async (write: Copy) => {
		try {
			await write(text);
			setCopied(true);
		} catch {
			setCopied(false);
		}
	};
	return (
		<span className="copyable">
			<span className="mono">{text}</span>
			{copy && (
				<button type="button" className="btn copy" onClick={() => press(copy)} aria-label={`Copy ${text}`}>
					{copied ? "Copied" : "Copy"}
				</button>
			)}
		</span>
	);
}

// A screen's title, with the screen's own buttons and, for a screen that reads, the one way to read it
// again: nothing polls.
export function Heading({ title, again, children }: { title: string; again?: (() => void) | undefined; children?: ReactNode }) {
	return (
		<div className="page-header">
			<h2>{title}</h2>
			{(children !== undefined || again) && (
				<div className="actions">
					{children}
					{again && (
						<button type="button" className="btn" onClick={again}>
							Read again
						</button>
					)}
				</div>
			)}
		</div>
	);
}

export const yesNo = (value: boolean) => (value ? "yes" : "no");

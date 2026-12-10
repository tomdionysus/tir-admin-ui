//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

/** @jsxRuntime automatic */

import { useEffect, useRef, useState } from "react";

// A confirmation in the UI's own idiom, not the browser's: what will happen, said plainly, and two
// buttons. Escape or the backdrop cancels.
export function Confirm({
	title,
	children,
	action,
	danger = false,
	onConfirm,
	onCancel,
}: {
	title: string;
	children: React.ReactNode;
	action: string;
	danger?: boolean;
	onConfirm: () => void;
	onCancel: () => void;
}) {
	const cancel = useRef<HTMLButtonElement>(null);
	useEffect(() => {
		// The document the dialog is in, so that Escape is heard wherever the focus is.
		const page = cancel.current?.ownerDocument;
		cancel.current?.focus();
		const key = (event: KeyboardEvent) => {
			if (event.key === "Escape") onCancel();
		};
		page?.addEventListener("keydown", key);
		return () => page?.removeEventListener("keydown", key);
	}, [onCancel]);

	return (
		<div className="dialog-backdrop" onClick={onCancel}>
			<div className="dialog" role="dialog" aria-modal="true" aria-label={title} onClick={event => event.stopPropagation()}>
				<h3>{title}</h3>
				<div>{children}</div>
				<div className="form-actions">
					<button type="button" className={danger ? "btn danger" : "btn primary"} onClick={onConfirm}>
						{action}
					</button>
					<button type="button" className="btn" ref={cancel} onClick={onCancel}>
						Cancel
					</button>
				</div>
			</div>
		</div>
	);
}

// A confirmation held by a screen: ask() opens it for one change, which runs only when confirmed.
export function useConfirm() {
	const [pending, setPending] = useState<{ title: string; body: React.ReactNode; action: string; danger: boolean; run: () => void } | null>(null);
	const ask = (title: string, body: React.ReactNode, action: string, run: () => void, danger = true) => setPending({ title, body, action, danger, run });
	const dialog = pending ? (
		<Confirm
			title={pending.title}
			action={pending.action}
			danger={pending.danger}
			onConfirm={() => {
				setPending(null);
				pending.run();
			}}
			onCancel={() => setPending(null)}
		>
			{pending.body}
		</Confirm>
	) : null;
	return { ask, dialog };
}

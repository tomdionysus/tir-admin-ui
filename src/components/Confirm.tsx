//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

/** @jsxRuntime automatic */

import { useLayoutEffect, useRef, useState } from "react";

// A confirmation in the UI's own idiom, not the browser's: what will happen, said plainly, and two
// buttons. Escape or the backdrop cancels. The dialog element is the backdrop, the size of the window,
// and what is seen as the dialog is in it.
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
	const shade = useRef<HTMLDialogElement>(null);
	const cancel = useRef<HTMLButtonElement>(null);

	// Escape closes the dialog by the browser's own hand. Not onClose: closing it below, when it is
	// taken away, is no cancel. One closed and opened again at once, as strict mode does, is open by
	// the time it is told.
	useLayoutEffect(() => {
		const dialog = shade.current;
		const closed = () => {
			if (!dialog?.open) onCancel();
		};
		dialog?.addEventListener("close", closed);
		return () => dialog?.removeEventListener("close", closed);
	}, [onCancel]);

	// Opened once, however often the screen is drawn. The browser keeps the focus off the page behind,
	// and close() gives it back to what had it, which needs the dialog still in the page: a layout
	// effect ends before it is taken out, a plain effect after.
	useLayoutEffect(() => {
		const dialog = shade.current;
		dialog?.showModal();
		cancel.current?.focus();
		return () => dialog?.close();
	}, []);

	return (
		<dialog className="dialog-backdrop" aria-label={title} ref={shade} onClick={onCancel}>
			<div className="dialog" onClick={event => event.stopPropagation()}>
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
		</dialog>
	);
}

// A confirmation held by a screen: ask() opens it for one change, which runs only when confirmed.
// Each ask has a Confirm of its own. Escape shuts a dialog at once but tells of it in a later task, and
// an ask that comes between would otherwise meet a dialog already opened once, and be cancelled by
// the late close.
export function useConfirm() {
	const asked = useRef(0);
	const [pending, setPending] = useState<{ id: number; title: string; body: React.ReactNode; action: string; danger: boolean; run: () => void } | null>(null);
	const ask = (title: string, body: React.ReactNode, action: string, run: () => void, danger = true) => {
		asked.current += 1;
		setPending({ id: asked.current, title, body, action, danger, run });
	};
	const dialog = pending ? (
		<Confirm
			key={pending.id}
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

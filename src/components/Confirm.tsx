//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

/** @jsxRuntime automatic */

import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";

// A modal dialog element, opened while it is drawn. Escape or the backdrop cancels; `focus`, if given,
// takes the focus, and otherwise the browser gives it to the first field.
function useModal(onCancel: () => void, focus?: RefObject<HTMLElement | null>) {
	const shade = useRef<HTMLDialogElement>(null);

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
		focus?.current?.focus();
		return () => dialog?.close();
		// The element to focus is read once, on opening.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	return shade;
}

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
	children: ReactNode;
	action: string;
	danger?: boolean;
	onConfirm: () => void;
	onCancel: () => void;
}) {
	const cancel = useRef<HTMLButtonElement>(null);
	const shade = useModal(onCancel, cancel);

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

// A form in a dialog: a record made or changed without leaving the screen. Submitting runs `onSubmit`,
// by the button or Enter in a field; the browser checks `required` and the like first. While `busy` the
// button waits. Escape or the backdrop cancels, as for a confirmation; the first field has the focus.
export function FormDialog({
	title,
	children,
	action,
	busy = false,
	danger = false,
	wide = false,
	onSubmit,
	onCancel,
}: {
	title: string;
	children: ReactNode;
	action: string;
	busy?: boolean;
	danger?: boolean;
	wide?: boolean;
	onSubmit: () => void;
	onCancel: () => void;
}) {
	const shade = useModal(onCancel);
	return (
		<dialog className="dialog-backdrop" aria-label={title} ref={shade} onClick={onCancel}>
			<form
				className={wide ? "dialog wide" : "dialog"}
				onClick={event => event.stopPropagation()}
				onSubmit={event => {
					event.preventDefault();
					if (!busy) onSubmit();
				}}
			>
				<h3>{title}</h3>
				{children}
				<div className="form-actions">
					<button type="submit" className={danger ? "btn danger" : "btn primary"} disabled={busy}>
						{action}
					</button>
					<button type="button" className="btn" onClick={onCancel}>
						Cancel
					</button>
				</div>
			</form>
		</dialog>
	);
}

// A confirmation held by a screen: ask() opens it for one change, which runs only when confirmed.
// Each ask has a Confirm of its own. Escape shuts a dialog at once but tells of it in a later task, and
// an ask that comes between would otherwise meet a dialog already opened once, and be cancelled by
// the late close.
export function useConfirm() {
	const asked = useRef(0);
	const [pending, setPending] = useState<{ id: number; title: string; body: ReactNode; action: string; danger: boolean; run: () => void } | null>(null);
	const ask = (title: string, body: ReactNode, action: string, run: () => void, danger = true) => {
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

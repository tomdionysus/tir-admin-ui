//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

/** @jsxRuntime automatic */

import { useState, type ReactNode } from "react";

export type Detail = {
	label: string;
	value: ReactNode;
	// The text a copy button gives to `onCopy`; none: no button.
	copy?: string;
	mono?: boolean;
};

// One record's fields, labelled, each value copyable where the service says it is worth copying (an
// id, a key, a topic) and the UI gives a way to: `copyText`, in a browser.
export function DetailPanel({ title, details, onCopy }: { title?: string; details: Detail[]; onCopy?: (text: string) => Promise<void> }) {
	const [copied, setCopied] = useState<string | undefined>(undefined);

	const copy = async (label: string, text: string, write: (text: string) => Promise<void>) => {
		try {
			await write(text);
			setCopied(label);
		} catch {
			setCopied(undefined);
		}
	};

	return (
		<section className="panel">
			{title && <h3>{title}</h3>}
			<dl className="details">
				{details.map(detail => (
					<div className="detail" key={detail.label}>
						<dt>{detail.label}</dt>
						<dd className={detail.mono ? "mono" : undefined}>
							{detail.value}
							{detail.copy !== undefined && onCopy && (
								<button type="button" className="btn copy" onClick={() => copy(detail.label, detail.copy!, onCopy)} aria-label={`Copy ${detail.label}`}>
									{copied === detail.label ? "Copied" : "Copy"}
								</button>
							)}
						</dd>
					</div>
				))}
			</dl>
		</section>
	);
}

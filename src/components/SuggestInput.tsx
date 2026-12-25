//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

/** @jsxRuntime automatic */

import { useId, type InputHTMLAttributes } from "react";

// A text input that offers values as the person types, and takes any other: a domain already known, a
// queue's name. The browser's own list, so the keyboard and a reader know it without code of ours,
// and it works in a shadow root, where the list is found by its id within the root.
export function SuggestInput({ suggestions, ...input }: { suggestions: string[] } & Omit<InputHTMLAttributes<HTMLInputElement>, "list">) {
	const list = useId();
	return (
		<>
			<input type="text" autoComplete="off" {...input} list={list} />
			<datalist id={list}>
				{suggestions.map(value => (
					<option key={value} value={value} />
				))}
			</datalist>
		</>
	);
}

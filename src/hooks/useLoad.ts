//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { useCallback, useEffect, useRef, useState } from "react";

import { errorOf } from "../lib/api";

// One thing read from the service: the value once it arrives, the error if it did not, and
// reload() to read it again after a change.
export function useLoad<T>(load: () => Promise<T>, deps: unknown[] = []) {
	const [value, setValue] = useState<T | undefined>(undefined);
	const [error, setError] = useState<string | undefined>(undefined);

	// How many times it has been asked: only the answer to the last one counts, whichever comes first.
	const asked = useRef(0);

	const reload = useCallback(async () => {
		const mine = ++asked.current;
		try {
			const read = await load();
			if (mine !== asked.current) return;
			setValue(read);
			setError(undefined);
		} catch (e) {
			if (mine === asked.current) setError(errorOf(e));
		}
	}, deps);

	useEffect(() => {
		reload();
	}, [reload]);

	return { value, error, reload };
}

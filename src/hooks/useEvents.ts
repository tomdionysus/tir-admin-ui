//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { createContext, useContext, useEffect, useRef, useState } from "react";

import type { Events, EventStream } from "../ports";

// Where the UI's streams come from, given at its root beside the API client: `cookieEvents` in a
// standalone UI, a `BearerEvents` in a plugin. One object, kept: another opens every stream again.
export const EventsContext = createContext<Events | undefined>(undefined);

export type EventsOptions = {
	// The SSE event names to listen for; none: unnamed messages ("message").
	events?: string[];
	// The first wait after a drop, doubled at each drop after, to at most `longest`; a connection that
	// opens starts it over.
	shortest?: number;
	longest?: number;
};

// A service's server-sent events (Lir's deliveries, Louhi's container states): each event's data, as
// JSON, to `onEvent`, and whether the stream is up. A dropped stream is opened again after a back-off
// with jitter, never given up unless the service has refused the sign-on; the browser's own retry is
// not relied on, as it does not back off.
export function useEvents<T = unknown>(url: string | undefined, onEvent: (data: T, event: string) => void, options: EventsOptions = {}) {
	const { events = ["message"], shortest = 1000, longest = 30000 } = options;
	const source = useContext(EventsContext);
	if (!source) throw new Error("useEvents needs an EventsContext above it");
	const [connected, setConnected] = useState(false);
	const [error, setError] = useState<string | undefined>(undefined);
	// The newest handler, so a render that makes a new one does not reopen the stream.
	const handler = useRef(onEvent);
	handler.current = onEvent;

	useEffect(() => {
		if (!url) return;
		let stream: EventStream | undefined;
		let cancel: (() => void) | undefined;
		let wait = shortest;
		let closed = false;

		const open = () => {
			stream = source.open(url);
			stream.onopen = () => {
				wait = shortest;
				setConnected(true);
				setError(undefined);
			};
			for (const name of events) {
				stream.addEventListener(name, message => {
					const data = (message as MessageEvent).data;
					try {
						handler.current(JSON.parse(data) as T, name);
					} catch {
						setError(`an event that is not JSON: ${String(data).slice(0, 80)}`);
					}
				});
			}
			stream.onerror = () => {
				stream?.close();
				setConnected(false);
				if (closed) return;
				if (stream?.unauthorised) {
					setError("the service ended the sign-on");
					return;
				}
				// Half the back-off, plus jitter over the other half, so many UIs a restart dropped do not
				// all come back at once.
				const delay = Math.round(wait / 2 + source.chance() * (wait / 2));
				wait = Math.min(wait * 2, longest);
				cancel = source.after(delay, open);
			};
		};
		open();

		return () => {
			closed = true;
			cancel?.();
			stream?.close();
			setConnected(false);
		};
	}, [url, source, shortest, longest, events.join(" ")]);

	return { connected, error };
}

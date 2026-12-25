//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// What the library uses outside itself. The real ones are in `adapters/`; a UI's composition root
// makes them and hands them over, and a test hands over its own.

// As much of an EventSource as useEvents uses.
export type EventStream = {
	onopen: ((event: Event) => void) | null;
	onerror: ((event: Event) => void) | null;
	addEventListener(name: string, listener: (event: MessageEvent) => void): void;
	close(): void;
	// True once the service has refused the sign-on (401): opening the stream again will not help. An
	// EventSource cannot tell, and has none.
	unauthorised?: boolean;
};

export interface Timer {
	// Runs `run` once, `milliseconds` from now, unless the function it answers is called first.
	after(milliseconds: number, run: () => void): () => void;
}

// Server-sent events, and the wait before a dropped stream is opened again.
export interface Events extends Timer {
	open(url: string): EventStream;
	// From 0 to 1, for jitter.
	chance(): number;
}

export interface Clock {
	// Milliseconds since the Unix epoch.
	now(): number;
}

// The browser's Web Locks, as the host's sign-on uses them.
export interface Locks {
	// Takes the lock `name` and holds it until the page closes; answers false if another page still
	// holds it once `wait` milliseconds have passed. It goes on the moment the lock comes free, so an
	// ordinary reload, whose old page lets go late, waits no longer than it must.
	hold(name: string, wait: number): Promise<boolean>;
}

export interface Entropy {
	bytes(count: number): Uint8Array<ArrayBuffer>;
	sha256(text: string): Promise<Uint8Array<ArrayBuffer>>;
}

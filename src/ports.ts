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
};

// Server-sent events, and the wait before a dropped stream is opened again.
export interface Events {
	open(url: string): EventStream;
	// Runs `run` once, `milliseconds` from now, unless the function it answers is called first.
	after(milliseconds: number, run: () => void): () => void;
	// From 0 to 1, for jitter.
	chance(): number;
}

export interface Entropy {
	bytes(count: number): Uint8Array<ArrayBuffer>;
	sha256(text: string): Promise<Uint8Array<ArrayBuffer>>;
}

//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { useCursorPages, type Page } from "./useCursorPages";
import { useLoad } from "./useLoad";

afterEach(cleanup);

// A service that answers each question when the test says, in any order.
function slowService<T>() {
	const asked: { answer: (value: T) => void; refuse: (error: Error) => void }[] = [];
	const ask = () => new Promise<T>((answer, refuse) => asked.push({ answer, refuse }));
	return { asked, ask };
}

describe("useLoad", () => {
	it("keeps the answer to the last question when an older one arrives after it", async () => {
		const { asked, ask } = slowService<string>();
		const { result, rerender } = renderHook(({ id }) => useLoad(ask, [id]), { initialProps: { id: "a" } });
		rerender({ id: "b" });
		await act(async () => asked[1].answer("b"));
		await act(async () => asked[0].answer("a"));
		expect(result.current.value).toBe("b");
	});

	it("does not show the error of an older question", async () => {
		const { asked, ask } = slowService<string>();
		const { result, rerender } = renderHook(({ id }) => useLoad(ask, [id]), { initialProps: { id: "a" } });
		rerender({ id: "b" });
		await act(async () => asked[1].answer("b"));
		await act(async () => asked[0].refuse(new Error("gone")));
		expect(result.current.value).toBe("b");
		expect(result.current.error).toBeUndefined();
	});
});

describe("useCursorPages", () => {
	it("keeps the answer to the last question when an older one arrives after it", async () => {
		const { asked, ask } = slowService<Page<string>>();
		const { result, rerender } = renderHook(({ filter }) => useCursorPages(ask, [filter]), { initialProps: { filter: "a" } });
		rerender({ filter: "b" });
		await act(async () => asked[1].answer({ items: ["b"], next: null }));
		await act(async () => asked[0].answer({ items: ["a"], next: "c2" }));
		expect(result.current.items).toEqual(["b"]);
		expect(result.current.hasNext).toBe(false);
	});
});

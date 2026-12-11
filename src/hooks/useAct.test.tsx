//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { act as settle, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { useAct } from "./useAct";

afterEach(cleanup);

describe("useAct", () => {
	it("is busy until every change has ended, refused ones included", async () => {
		const { result } = renderHook(() => useAct());
		expect(result.current.busy).toBe(false);

		let finish = () => {};
		let refuse = (_: Error) => {};
		await settle(async () => {
			result.current.act(() => new Promise<void>(done => (finish = done)));
			result.current.act(() => new Promise<void>((_, fail) => (refuse = fail)));
		});
		expect(result.current.busy).toBe(true);

		await settle(async () => finish());
		expect(result.current.busy).toBe(true);
		await settle(async () => refuse(new Error("in use")));
		expect(result.current.busy).toBe(false);
		expect(result.current.error).toBe("in use");
	});

	it("stays busy while what changed is read again", async () => {
		let read = () => {};
		const { result } = renderHook(() => useAct(() => new Promise<void>(done => (read = done))));
		await settle(async () => {
			result.current.act(async () => {}, "Saved");
		});
		expect(result.current.message).toBe("Saved");
		expect(result.current.busy).toBe(true);
		await settle(async () => read());
		expect(result.current.busy).toBe(false);
	});
});

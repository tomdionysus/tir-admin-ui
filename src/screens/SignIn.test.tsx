//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "../lib/api";
import { SignIn } from "./SignIn";

afterEach(cleanup);

describe("SignIn", () => {
	it("signs in by the service's name and password, and says a refusal, the password cleared", async () => {
		const onPassword = vi.fn().mockRejectedValueOnce(new ApiError(401, "refused", "that name and password do not match")).mockResolvedValueOnce(undefined);
		render(<SignIn service="Louhi" onPassword={onPassword} />);
		expect(screen.getByRole("heading", { name: "Sign in to Louhi" })).toBeTruthy();
		fireEvent.change(screen.getByLabelText("Name"), { target: { value: "alice" } });
		fireEvent.change(screen.getByLabelText("Password"), { target: { value: "wrong" } });
		await act(async () => fireEvent.click(screen.getByRole("button", { name: "Sign in" })));
		expect(onPassword).toHaveBeenCalledWith("alice", "wrong");
		expect(screen.getByRole("alert").textContent).toBe("that name and password do not match");
		expect((screen.getByLabelText("Password") as HTMLInputElement).value).toBe("");
		expect(screen.queryByRole("button", { name: "Sign in with Lugh" })).toBeNull();
	});

	it("signs in by Lugh, and says why when the browser cannot be sent there", async () => {
		const onLugh = vi.fn().mockRejectedValueOnce(new Error("no storage")).mockResolvedValueOnce(undefined);
		render(<SignIn service="Kvasir" onLugh={onLugh} />);
		expect(screen.queryByLabelText("Password")).toBeNull();
		await act(async () => fireEvent.click(screen.getByRole("button", { name: "Sign in with Lugh" })));
		expect(screen.getByRole("alert").textContent).toBe("no storage");
		await act(async () => fireEvent.click(screen.getByRole("button", { name: "Sign in with Lugh" })));
		expect(onLugh).toHaveBeenCalledTimes(2);
		expect(screen.queryByRole("alert")).toBeNull();
	});
});

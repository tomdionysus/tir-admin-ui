//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { createContext, useContext } from "react";

import type { ApiClient } from "../lib/api";

// One API client for the whole UI, given at its root; a test gives its own.
export const ApiContext = createContext<ApiClient | undefined>(undefined);

// The client the root gave, as the UI's own subclass of ApiClient.
export function useApi<T extends ApiClient = ApiClient>(): T {
	const api = useContext(ApiContext);
	if (!api) throw new Error("useApi needs an ApiContext above it");
	return api as T;
}

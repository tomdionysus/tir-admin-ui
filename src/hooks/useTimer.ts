//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { createContext, useContext } from "react";

import type { Timer } from "../ports";

// The timer the root gives the screens for a pause (browserTimer, in a browser), or none: then what
// would wait happens at once.
export const TimerContext = createContext<Timer | undefined>(undefined);

export function useTimer(): Timer | undefined {
	return useContext(TimerContext);
}

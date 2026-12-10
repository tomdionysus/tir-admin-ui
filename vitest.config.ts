//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

// The library runs in a real browser, as it will; the rules over its source run in Node.
export default defineConfig({
	test: {
		attachmentsDir: "build/attachments",
		projects: [
			{ test: { name: "rules", include: ["scripts/**/*.test.ts"] } },
			{
				test: {
					name: "library",
					include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
					browser: { enabled: true, provider: playwright(), headless: true, instances: [{ browser: "chromium" }], screenshotFailures: false },
				},
			},
		],
	},
});

//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { useCallback, useState } from "react";

import type { Entropy } from "../ports";
import { base64url } from "./lughSignIn";

// A creation's Change-Id (Lugh's web standard 1.5): 16 random bytes in unpadded base64url. The same
// id and the same body sent again answer the record there is rather than a second one.
export function newChangeId(entropy: Entropy): string {
	return base64url(entropy.bytes(16));
}

// The Change-Id of the creation a form is making: held while its submit is retried, new once the
// person changes `body` and when `next` is called, after a creation is done and another begins. The
// client making one per call would defeat it.
export function useChangeId(entropy: Entropy, body: unknown): { id: string; next: () => void } {
	const shape = JSON.stringify(body) ?? "";
	const [held, setHeld] = useState(() => ({ shape, id: newChangeId(entropy) }));
	const next = useCallback(() => setHeld({ shape, id: newChangeId(entropy) }), [entropy, shape]);
	if (held.shape === shape) return { id: held.id, next };
	// Another body is another creation: a new id, kept from this draw on.
	const fresh = { shape, id: newChangeId(entropy) };
	setHeld(fresh);
	return { id: fresh.id, next };
}

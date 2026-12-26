//
// Tir Admin UI - The Administration Component Library
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// tir-admin-ui: the one admin UI of the Tir stack. It is source, TypeScript and CSS, compiled by the
// consumer's Vite; nothing is published. The styles are one file, "tir-admin-ui/styles/all.css", and
// the plugin contract is "tir-admin-ui/contract", which needs no React.

export { BearerEvents, browserFetch, browserTimer, cookieEvents, copyText, webEntropy } from "./adapters/browser";
export type { Entropy, Events, EventStream, Timer } from "./ports";

export { ApiClient, ApiError, errorOf, madeOf, NOT_HELD, type Evidence, type Guard, type Spread, type Versioned } from "./lib/api";
export { newChangeId, useChangeId } from "./lib/changeId";
export { when, whenMs } from "./lib/format";
export { stepUp, type StepUp } from "./lib/challenge";
export { challengeOf, finishLughSignIn, lughSignInUrl, type LughCode, type LughSignInConfig } from "./lib/lughSignIn";
export { visible, type Section } from "./lib/sections";

export { ApiContext, useApi } from "./hooks/useApi";
export { TimerContext, useTimer } from "./hooks/useTimer";
export { useAct } from "./hooks/useAct";
export { useCursorPages, type Page } from "./hooks/useCursorPages";
export { listParams, noQuery, type FieldFilter, type ListQuery } from "./lib/listQuery";
export { EventsContext, useEvents, type EventsOptions } from "./hooks/useEvents";
export { useLoad } from "./hooks/useLoad";
export { useReading, type Reading } from "./hooks/useReading";

export { Details, Disclosure, Fields, Preformatted, type Field } from "./components/Blocks";
export { Confirm, FormDialog, useConfirm } from "./components/Confirm";
export { DataTable, type Column, type Ordering, type Paging, type Searching } from "./components/DataTable";
export { DetailPanel, type Detail } from "./components/DetailPanel";
export { Messages, spreadText } from "./components/Messages";
export { NavBar, SubNavBar } from "./components/NavBar";
export { SecretOnce } from "./components/SecretOnce";
export { SuggestInput } from "./components/SuggestInput";
export { StatusPill, type Tone } from "./components/StatusPill";

export { AdminShell, type AdminShellProps } from "./layout/AdminShell";
export { FrameBar, FrameEnded, FramePage } from "./layout/Frame";
export { AddressError, besideModule } from "./lib/address";
export { BaseError, basePathOf, pathFrom, readBase, segmentOf } from "./lib/paths";
export { SignIn } from "./screens/SignIn";
export { dannanRoutes, dannanSections } from "./screens/Dannan";
export { Overview } from "./screens/Overview";
export { Copyable, Heading, readScopes, refusedText, Shown, type Copy } from "./screens/Reading";

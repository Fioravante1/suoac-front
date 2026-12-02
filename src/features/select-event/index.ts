// Public API client-safe. O cookie do evento selecionado e `server-only` e so as
// Server Actions do slice o leem e gravam.
export { SelectedEventProvider, useEventSwitcher, useSelectedEvent, useWorkingEvent } from "./model";
export type { EventSwitcherItem, EventSwitcherState, SelectedEventState, WorkingEventState } from "./model";
export { EventSwitcherMenu, EventSwitcherSheet } from "./ui";
export type { EventSwitcherAction } from "./ui";

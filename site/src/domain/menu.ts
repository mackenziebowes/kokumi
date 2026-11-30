export type MenuState =
  | { status: "closed" }
  | { status: "open" }
  | { status: "section"; id: string };

export type MenuEvent =
  | { type: "open" }
  | { type: "close" }
  | { type: "toggle"; id: string };

export const menuClosed: MenuState = { status: "closed" };

export function menuTransition(state: MenuState, event: MenuEvent): MenuState {
  if (event.type === "close") return menuClosed;
  if (event.type === "open") return state.status === "closed" ? { status: "open" } : state;
  if (state.status === "closed" || event.id.length === 0) return state.status === "closed" ? state : { status: "open" };
  if (state.status === "section" && state.id === event.id) return { status: "open" };
  return { status: "section", id: event.id };
}

// Stands in for react-native in tests: just enough of Platform, AppState and View.
import { createElement, type ReactNode } from "react";

type Listener = (state: string) => void;
const listeners = new Set<Listener>();

export const Platform = { OS: "ios" as "ios" | "android" | "web" };

export const AppState = {
  currentState: "active",
  addEventListener(_event: "change", listener: Listener) {
    listeners.add(listener);
    return { remove: () => listeners.delete(listener) };
  },
};

export function View({ children }: { children?: ReactNode }) {
  return createElement("div", null, children);
}

/** Test helper: the app moves to the background or comes back. */
export function setAppState(state: "active" | "background" | "inactive") {
  AppState.currentState = state;
  for (const listener of listeners) listener(state);
}

export function resetReactNative() {
  listeners.clear();
  AppState.currentState = "active";
  Platform.OS = "ios";
}

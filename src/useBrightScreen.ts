import { useEffect } from "react";
import { holdScreen } from "./device";

export interface BrightScreenOptions {
  /**
   * Whether the screen should be bright right now. Pass your navigation library's
   * "is this screen focused" value here. Defaults to `true`: bright while mounted.
   */
  active?: boolean;
  /** Brightness from 0 to 1. Defaults to 1, the maximum. */
  level?: number;
  /** Keep the screen from going to sleep while active. Needs expo-keep-awake. Defaults to `true`. */
  keepAwake?: boolean;
}

/**
 * Raises the screen brightness while `active`, and puts it back when it is not,
 * when the component unmounts, and while the app is in the background.
 */
export function useBrightScreen({ active = true, level = 1, keepAwake = true }: BrightScreenOptions = {}): void {
  useEffect(() => {
    if (!active) return;
    return holdScreen(level, keepAwake);
  }, [active, level, keepAwake]);
}

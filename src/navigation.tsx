// Bright only while the screen is the one in front. Works with React Navigation and Expo Router.
//
// A screen that sits under another one in a stack or a tab stays mounted, so on its
// own a bright zone there would keep the brightness up after the user has moved on.
import { useIsFocused } from "@react-navigation/native";
import { BrightZone, useBrightScreen, type BrightScreenOptions, type BrightZoneProps } from "./index";

/** `useBrightScreen`, bright only while the screen it is used in has focus. */
export function useBrightScreenOnFocus({ active = true, level }: BrightScreenOptions = {}): void {
  const focused = useIsFocused();
  useBrightScreen({ active: focused && active, level });
}

/** `BrightZone`, bright only while the screen it is on has focus. */
export function FocusBrightZone({ active = true, ...props }: BrightZoneProps) {
  const focused = useIsFocused();
  return <BrightZone {...props} active={focused && active} />;
}

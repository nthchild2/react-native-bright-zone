// The drivers for Expo apps: expo-brightness and expo-keep-awake.
import * as Brightness from "expo-brightness";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { Platform } from "react-native";
import type { BrightnessDriver } from "./controller";
import type { KeepAwakeDriver } from "./screen";

/** Browsers do not let a page change the screen, so on the web both drivers do nothing. */
const isWeb = () => Platform.OS === "web";

export function expoBrightness(): BrightnessDriver {
  if (isWeb()) return { read: async () => 1, write: async () => {}, restore: async () => {} };
  return {
    read: () => Brightness.getBrightnessAsync(),
    write: (level) => Brightness.setBrightnessAsync(level),
    restore: (original) =>
      // On Android a written value overrides the system setting for the whole app, so
      // writing the old value back would pin it. Removing the override is what restores it.
      // On iOS there is no override to remove: the old value has to be written back.
      Platform.OS === "android" ? Brightness.restoreSystemBrightnessAsync() : Brightness.setBrightnessAsync(original),
  };
}

export function expoKeepAwake(): KeepAwakeDriver {
  if (isWeb()) return { activate: () => {}, deactivate: () => {} };
  return {
    activate: (tag) => activateKeepAwakeAsync(tag),
    deactivate: (tag) => deactivateKeepAwake(tag),
  };
}

// Connects the controller to the real device: the screen, the app's state and the sleep timer.
import * as Brightness from "expo-brightness";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { AppState, Platform } from "react-native";
import { createBrightnessController, type BrightnessController, type BrightnessDriver } from "./controller";

const noScreen: BrightnessDriver = {
  read: async () => 1,
  write: async () => {},
  restore: async () => {},
};

function deviceDriver(): BrightnessDriver {
  // Browsers do not let a page change the screen brightness.
  if (Platform.OS === "web") return noScreen;
  return {
    read: () => Brightness.getBrightnessAsync(),
    write: (level) => Brightness.setBrightnessAsync(level),
    restore: (original) =>
      // On Android a written value overrides the system setting for the whole app, so
      // writing the old value back would pin it. Handing control back is what restores it.
      // On iOS there is no such override: the old value has to be written back.
      Platform.OS === "android" ? Brightness.restoreSystemBrightnessAsync() : Brightness.setBrightnessAsync(original),
  };
}

let controller: BrightnessController | null = null;
let holderCount = 0;

/** One controller for the whole app, so every bright zone agrees on what the screen should do. */
function getController(): BrightnessController {
  if (controller) return controller;
  controller = createBrightnessController(deviceDriver(), {
    // A failed brightness change must never crash the screen showing the ticket.
    onError: (error) => console.warn("[react-native-bright-zone] could not change the brightness", error),
  });
  if (AppState.currentState !== "active") controller.suspend();
  AppState.addEventListener("change", (state) => {
    if (state === "active") controller?.resume();
    else controller?.suspend();
  });
  return controller;
}

/** Holds the screen bright, and awake if asked. Returns the function that lets go. */
export function holdScreen(level: number, keepAwake: boolean): () => void {
  const release = getController().acquire(level);

  // The sleep timer is held per caller, under its own tag, so one letting go does not wake up the rest.
  const stayAwake = keepAwake && Platform.OS !== "web";
  holderCount += 1;
  const tag = `react-native-bright-zone-${holderCount}`;
  if (stayAwake) activateKeepAwakeAsync(tag).catch(() => {});

  return () => {
    release();
    if (stayAwake) deactivateKeepAwake(tag).catch(() => {});
  };
}

// One device screen: its brightness, its sleep timer, and the app going to the background.
import { AppState } from "react-native";
import { createBrightnessController, type BrightnessDriver } from "./controller";

/** How to stop the screen from going to sleep. Each caller holds it under its own tag. */
export interface KeepAwakeDriver {
  activate(tag: string): Promise<void> | void;
  deactivate(tag: string): Promise<void> | void;
}

export interface Screen {
  /** Keeps the screen at least this bright. Returns the function that lets go. */
  holdBrightness(level: number): () => void;
  /** Keeps the screen from sleeping. Returns the function that lets go. */
  holdAwake(): () => void;
  /** Starts following the app in and out of the background. Returns the function that stops. */
  connect(): () => void;
}

export interface ScreenOptions {
  brightness: BrightnessDriver;
  /** Without one, the screen follows its normal sleep timer. */
  keepAwake?: KeepAwakeDriver | null;
  onError?: (error: unknown) => void;
}

function warn(error: unknown) {
  console.warn("[react-native-bright-zone] could not change the screen", error);
}

let tagCount = 0;

export function createScreen({ brightness, keepAwake = null, onError = warn }: ScreenOptions): Screen {
  // A refused change must never crash the screen that is showing the ticket.
  const controller = createBrightnessController(brightness, { onError });

  /** Runs a driver call that may or may not return a promise, sending any failure to onError. */
  function attempt(call: () => Promise<void> | void) {
    try {
      Promise.resolve(call()).catch(onError);
    } catch (error) {
      onError(error);
    }
  }

  return {
    holdBrightness: (level) => controller.acquire(level),

    holdAwake() {
      if (!keepAwake) return () => {};
      tagCount += 1;
      const tag = `react-native-bright-zone-${tagCount}`;
      attempt(() => keepAwake.activate(tag));
      return () => attempt(() => keepAwake.deactivate(tag));
    },

    connect() {
      if (AppState.currentState === "active") controller.resume();
      else controller.suspend();
      const subscription = AppState.addEventListener("change", (state) => {
        if (state === "active") controller.resume();
        else controller.suspend();
      });
      return () => subscription.remove();
    },
  };
}

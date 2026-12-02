// Builds the hooks and components around a set of default drivers. The main entry
// passes Expo's; the core entry passes none, so it never imports an Expo module.
import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from "react";
import { View, type ViewProps } from "react-native";
import type { BrightnessDriver } from "./controller";
import { createScreen, type KeepAwakeDriver, type Screen } from "./screen";

export interface BrightScreenOptions {
  /**
   * Whether the screen should be bright right now. Defaults to `true`: bright while mounted.
   * A screen under another one in a navigator stays mounted, so pass its focus here,
   * or use the components from "react-native-bright-zone/navigation".
   */
  active?: boolean;
  /** Brightness from 0 to 1. Defaults to 1. The screen is never made dimmer than it already is. */
  level?: number;
}

export interface BrightZoneProps extends BrightScreenOptions, ViewProps {
  /** Also keep the screen from going to sleep while active. Defaults to `true`. */
  keepAwake?: boolean;
  children?: ReactNode;
}

export interface BrightZoneProviderProps {
  /** How to read and change the brightness. Keep the same object between renders. */
  brightness?: BrightnessDriver;
  /** How to keep the screen awake. Keep the same object between renders. */
  keepAwake?: KeepAwakeDriver;
  /** Called when the device refuses a change. Defaults to a console warning. */
  onError?: (error: unknown) => void;
  children?: ReactNode;
}

export interface Defaults {
  brightness?: () => BrightnessDriver;
  keepAwake?: () => KeepAwakeDriver;
}

// Shared by both entries, so a provider from one serves hooks from the other.
const ScreenContext = createContext<Screen | null>(null);

const MISSING_DRIVER =
  'react-native-bright-zone/core has no built-in way to change the brightness. ' +
  'Wrap your app in <BrightZoneProvider brightness={...}>, or import from "react-native-bright-zone" to use Expo\'s.';

export function createBrightZone(defaults: Defaults) {
  let defaultScreen: Screen | null = null;

  /** The screen used when there is no provider: one per app, alive for as long as the app is. */
  function getDefaultScreen(): Screen {
    if (defaultScreen) return defaultScreen;
    if (!defaults.brightness) throw new Error(MISSING_DRIVER);
    defaultScreen = createScreen({ brightness: defaults.brightness(), keepAwake: defaults.keepAwake?.() });
    defaultScreen.connect();
    return defaultScreen;
  }

  function useScreen(): Screen {
    return useContext(ScreenContext) ?? getDefaultScreen();
  }

  /**
   * Raises the screen brightness while `active`, and puts it back when it is not,
   * when the component unmounts, and while the app is in the background.
   */
  function useBrightScreen({ active = true, level = 1 }: BrightScreenOptions = {}): void {
    const screen = useScreen();
    useEffect(() => {
      if (!active) return;
      return screen.holdBrightness(level);
    }, [screen, active, level]);
  }

  /** Keeps the screen from going to sleep while `active`. */
  function useStayAwake(active = true): void {
    const screen = useScreen();
    useEffect(() => {
      if (!active) return;
      return screen.holdAwake();
    }, [screen, active]);
  }

  /**
   * A View that keeps the screen bright, and awake, while it is mounted and `active`.
   * Put anything meant to be scanned inside: a QR code, a barcode, a pass.
   */
  function BrightZone({ active = true, level, keepAwake = true, children, ...viewProps }: BrightZoneProps) {
    useBrightScreen({ active, level });
    useStayAwake(active && keepAwake);
    return <View {...viewProps}>{children}</View>;
  }

  /**
   * Replaces how the brightness and the sleep timer are controlled for everything inside it.
   * Use it to plug in another brightness library, or to receive errors.
   */
  function BrightZoneProvider({ brightness, keepAwake, onError, children }: BrightZoneProviderProps) {
    // Read through a ref, so passing a new function on every render does not rebuild the screen.
    const onErrorRef = useRef(onError);
    onErrorRef.current = onError;

    const screen = useMemo(() => {
      const brightnessDriver = brightness ?? defaults.brightness?.();
      if (!brightnessDriver) throw new Error(MISSING_DRIVER);
      return createScreen({
        brightness: brightnessDriver,
        keepAwake: keepAwake ?? defaults.keepAwake?.(),
        onError: (error) => {
          if (onErrorRef.current) onErrorRef.current(error);
          else console.warn("[react-native-bright-zone] could not change the screen", error);
        },
      });
    }, [brightness, keepAwake]);

    useEffect(() => screen.connect(), [screen]);

    return <ScreenContext.Provider value={screen}>{children}</ScreenContext.Provider>;
  }

  return { useBrightScreen, useStayAwake, BrightZone, BrightZoneProvider };
}

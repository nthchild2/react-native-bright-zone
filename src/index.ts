// The main entry: ready to use in Expo apps, with Expo's brightness and keep-awake modules.
import { createBrightZone } from "./create";
import { expoBrightness, expoKeepAwake } from "./expo";

export const { useBrightScreen, useStayAwake, BrightZone, BrightZoneProvider } = createBrightZone({
  brightness: expoBrightness,
  keepAwake: expoKeepAwake,
});

export type { BrightnessDriver } from "./controller";
export type { BrightScreenOptions, BrightZoneProps, BrightZoneProviderProps } from "./create";
export type { KeepAwakeDriver } from "./screen";

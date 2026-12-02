// The same hooks and components with no drivers built in, for apps without Expo modules.
// Give yours to <BrightZoneProvider brightness={...} keepAwake={...}>.
import { createBrightZone } from "./create";

export const { useBrightScreen, useStayAwake, BrightZone, BrightZoneProvider } = createBrightZone({});

export type { BrightnessDriver } from "./controller";
export type { BrightScreenOptions, BrightZoneProps, BrightZoneProviderProps } from "./create";
export type { KeepAwakeDriver } from "./screen";

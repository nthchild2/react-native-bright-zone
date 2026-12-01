import type { ReactNode } from "react";
import { View, type ViewProps } from "react-native";
import { useBrightScreen, type BrightScreenOptions } from "./useBrightScreen";

export interface BrightZoneProps extends BrightScreenOptions, ViewProps {
  children?: ReactNode;
}

/**
 * A View that keeps the screen bright while it is mounted and `active`.
 * Put anything meant to be scanned inside: a QR code, a barcode, a pass.
 */
export function BrightZone({ active, level, keepAwake, children, ...viewProps }: BrightZoneProps) {
  useBrightScreen({ active, level, keepAwake });
  return <View {...viewProps}>{children}</View>;
}

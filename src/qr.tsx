import QRCode from "react-native-qrcode-svg";
import type { ViewProps } from "react-native";
import { BrightZone } from "./BrightZone";
import type { BrightScreenOptions } from "./useBrightScreen";

export interface BrightQRCodeProps extends BrightScreenOptions, Pick<ViewProps, "style" | "testID" | "accessibilityLabel"> {
  /** The text or URL the code carries. */
  value: string;
  /** Width and height of the code, in points. Defaults to 200. */
  size?: number;
  /** Colour of the dark squares. Defaults to black. */
  color?: string;
  /** Colour behind them. Defaults to white, even when the app is in dark mode. */
  backgroundColor?: string;
  /** How much damage the code survives: L, M, Q or H. Higher makes a denser code. Defaults to M. */
  errorCorrection?: "L" | "M" | "Q" | "H";
  /** Blank margin around the code, in points. Defaults to a tenth of `size`. */
  quietZone?: number;
}

/**
 * A QR code that makes the screen bright while it is showing.
 *
 * It is always dark on light unless you say otherwise: scanners read contrast,
 * and an inverted or themed code is the usual reason one fails at the door.
 */
export function BrightQRCode({
  value,
  size = 200,
  color = "#000000",
  backgroundColor = "#FFFFFF",
  errorCorrection = "M",
  quietZone = Math.round(size / 10),
  active,
  level,
  keepAwake,
  accessibilityLabel = "QR code",
  ...viewProps
}: BrightQRCodeProps) {
  return (
    <BrightZone active={active} level={level} keepAwake={keepAwake} accessibilityLabel={accessibilityLabel} {...viewProps}>
      <QRCode value={value} size={size} color={color} backgroundColor={backgroundColor} ecl={errorCorrection} quietZone={quietZone} />
    </BrightZone>
  );
}

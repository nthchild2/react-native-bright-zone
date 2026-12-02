import type { StyleProp, ViewStyle } from "react-native";
import QRCode, { type QRCodeProps } from "react-native-qrcode-svg";
import { BrightZone, type BrightScreenOptions } from "./index";

/**
 * Everything react-native-qrcode-svg accepts, under its own names, plus the bright
 * zone options. Anywhere a QRCode works, a BrightQRCode works too.
 */
export interface BrightQRCodeProps extends QRCodeProps, BrightScreenOptions {
  /** Also keep the screen from going to sleep while active. Defaults to `true`. */
  keepAwake?: boolean;
  /** Style of the View around the code. */
  containerStyle?: StyleProp<ViewStyle>;
  /** What a screen reader says for the code. Defaults to "QR code". */
  accessibilityLabel?: string;
}

/**
 * A QR code that makes the screen bright while it is showing.
 *
 * It is dark on light unless you say otherwise, even in dark mode: scanners read
 * contrast, and an inverted or themed code is the usual reason one fails at the door.
 */
export function BrightQRCode({
  active,
  level,
  keepAwake,
  containerStyle,
  accessibilityLabel = "QR code",
  size = 200,
  color = "#000000",
  backgroundColor = "#FFFFFF",
  ecl = "M",
  quietZone = Math.round(size / 10),
  ...qrProps
}: BrightQRCodeProps) {
  return (
    <BrightZone active={active} level={level} keepAwake={keepAwake} style={containerStyle} accessibilityLabel={accessibilityLabel}>
      <QRCode size={size} color={color} backgroundColor={backgroundColor} ecl={ecl} quietZone={quietZone} {...qrProps} />
    </BrightZone>
  );
}

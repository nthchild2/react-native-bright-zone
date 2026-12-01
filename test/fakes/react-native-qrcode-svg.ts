// Stands in for react-native-qrcode-svg in tests: shows the props it was given.
import { createElement } from "react";

export default function QRCode(props: Record<string, unknown>) {
  return createElement("div", { "data-testid": "qr", "data-props": JSON.stringify(props) });
}

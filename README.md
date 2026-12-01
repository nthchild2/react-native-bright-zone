# react-native-bright-zone

Raise the screen brightness while a QR code, barcode or pass is on screen, and put it back when it is not.

Scanners at a door or a gate fail on dim screens. Every app that shows a ticket ends up writing the same code: turn the brightness up, remember what it was, put it back when the user leaves, and do not get it wrong when the app goes to the background. This package is that code, tested.

```tsx
import { BrightQRCode } from "react-native-bright-zone/qr";

<BrightQRCode value={ticket.code} size={240} />
```

## Install

```bash
npx expo install react-native-bright-zone expo-brightness
```

For the QR component, also:

```bash
npx expo install react-native-qrcode-svg react-native-svg
```

It needs Expo modules (`expo-brightness` and `expo-keep-awake`, which comes with `expo`). It works in Expo apps and in bare React Native apps that have Expo modules installed.

## Three ways to use it

### A QR code

```tsx
import { BrightQRCode } from "react-native-bright-zone/qr";

<BrightQRCode value="https://example.com/t/123" />
```

### Anything else you scan

Wrap it in `BrightZone`. It is a `View` that keeps the screen bright while it is mounted.

```tsx
import { BrightZone } from "react-native-bright-zone";

<BrightZone>
  <Barcode value={pass.number} />
</BrightZone>
```

### Just the behaviour

```tsx
import { useBrightScreen } from "react-native-bright-zone";

useBrightScreen({ active: isShowingTicket });
```

## Only while the screen is focused

In a stack or tab navigator a screen stays mounted after the user moves on. Pass your navigator's focus value as `active`:

```tsx
import { useIsFocused } from "@react-navigation/native"; // or from "expo-router"

const focused = useIsFocused();
<BrightQRCode value={ticket.code} active={focused} />
```

## Options

These work on the hook and on both components.

| Option | Default | What it does |
| --- | --- | --- |
| `active` | `true` | Bright while `true`. Restored while `false`. |
| `level` | `1` | Brightness from 0 to 1. |
| `keepAwake` | `true` | Keeps the screen from going to sleep while active. |

`BrightQRCode` also takes:

| Prop | Default | What it does |
| --- | --- | --- |
| `value` | required | The text or URL in the code. |
| `size` | `200` | Width and height, in points. |
| `color` | black | Colour of the dark squares. |
| `backgroundColor` | white | Colour behind them. White even in dark mode: scanners read contrast. |
| `errorCorrection` | `"M"` | `L`, `M`, `Q` or `H`. Higher survives more damage and makes a denser code. |
| `quietZone` | a tenth of `size` | Blank margin around the code, in points. |

## What it takes care of

- **Putting the brightness back.** When `active` turns false, when the component unmounts, and while the app is in the background.
- **Coming back.** If the app returns to the foreground with the code still showing, the screen goes bright again. If the user changed the brightness while away, that new value is the one restored later.
- **Several at once.** Two bright zones on screen share one request to the device. The brightest wins, and the screen is restored only when the last one goes away.
- **iOS and Android differences.** iOS has no "undo": the previous value is written back. On Android a written value overrides the system setting for the whole app, so the override is removed instead.
- **Web.** Browsers cannot change screen brightness. The components render and the brightness part does nothing.
- **Failures.** If the device refuses a change, it logs a warning and the code stays on screen.

## What it does not do

- It does not ask for the Android permission to change the system-wide brightness. It only changes the brightness of your app's window, which needs no permission.
- It does not scan codes. It is for the screen being scanned.

## Development

```bash
npm install
npm test
npm run typecheck
npm run build
```

The logic that decides when to raise and restore lives in `src/controller.ts` and has no React Native in it, so it is tested directly. The hook and components are tested against small stand-ins for the native modules, in `test/fakes`.

## License

MIT

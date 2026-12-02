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

Not using Expo modules? See [Without Expo](#without-expo).

## Use

### A QR code

`BrightQRCode` takes every prop of [`react-native-qrcode-svg`](https://github.com/Expensify/react-native-qrcode-svg), under the same names, so it goes anywhere a `QRCode` goes.

```tsx
import { BrightQRCode } from "react-native-bright-zone/qr";

<BrightQRCode value="https://example.com/t/123" logo={logo} ecl="H" />
```

It differs from `QRCode` in its defaults: black on white even in dark mode, and a blank margin a tenth of its size. Scanners read contrast and need to find the edges.

### Anything else you scan

Wrap it in `BrightZone`. It is a `View` that keeps the screen bright, and awake, while it is mounted.

```tsx
import { BrightZone } from "react-native-bright-zone";

<BrightZone>
  <Barcode value={pass.number} />
</BrightZone>
```

### Just the behaviour

Two hooks, one job each.

```tsx
import { useBrightScreen, useStayAwake } from "react-native-bright-zone";

useBrightScreen({ active: isShowingTicket });
useStayAwake(isShowingTicket);
```

## Only while the screen is focused

In a stack or tab navigator a screen stays mounted after the user moves on, so a bright zone on it would keep the brightness up. With React Navigation or Expo Router, use the versions that follow the screen's focus:

```tsx
import { FocusBrightZone, useBrightScreenOnFocus } from "react-native-bright-zone/navigation";

<FocusBrightZone>
  <Barcode value={pass.number} />
</FocusBrightZone>
```

With another navigation library, pass its focus value yourself:

```tsx
<BrightQRCode value={ticket.code} active={isFocused} />
```

## Options

| Option | On | Default | What it does |
| --- | --- | --- | --- |
| `active` | everything | `true` | Bright while `true`. Restored while `false`. |
| `level` | everything | `1` | Brightness from 0 to 1. The screen is never made dimmer than the user had it. |
| `keepAwake` | `BrightZone`, `BrightQRCode` | `true` | Also keeps the screen from going to sleep. |
| `containerStyle` | `BrightQRCode` | none | Style of the View around the code. |

## What it takes care of

- **Putting the brightness back.** When `active` turns false, when the component unmounts, and while the app is in the background.
- **Coming back.** If the app returns to the foreground with the code still showing, the screen goes bright again. If the user changed the brightness while away, that new value is the one restored later.
- **Never dimming.** If the screen is already brighter than `level`, it stays as it is.
- **Several at once.** Two bright zones on screen share one request to the device. The brightest wins, and the screen is restored only when the last one goes away.
- **iOS and Android differences.** iOS has no "undo": the previous value is written back. On Android a written value overrides the system setting for the whole app, so the override is removed instead.
- **Web.** Browsers cannot change screen brightness. The components render and the rest does nothing.
- **Failures.** If the device refuses a change, the code stays on screen and you get a warning, or a call to your `onError`.

## Without Expo

Everything goes through two small interfaces. Implement them with the library you already use, and import from `react-native-bright-zone/core`, which contains no Expo code:

```tsx
import { BrightZone, BrightZoneProvider, type BrightnessDriver } from "react-native-bright-zone/core";
import { getBrightnessLevel, setBrightnessLevel } from "@reeq/react-native-device-brightness";

const brightness: BrightnessDriver = {
  read: async () => getBrightnessLevel(),
  write: async (level) => setBrightnessLevel(level),
  restore: async (original) => setBrightnessLevel(original),
};

<BrightZoneProvider brightness={brightness}>
  <App />
</BrightZoneProvider>
```

| Interface | Methods |
| --- | --- |
| `BrightnessDriver` | `read()` gives the current brightness. `write(level)` sets it. `restore(original)` puts the screen back, given what `read` returned before the first `write`. |
| `KeepAwakeDriver` | `activate(tag)` and `deactivate(tag)`. Optional: without one the screen follows its normal sleep timer. |

Define the drivers outside your component, or memoize them: a new object on every render rebuilds the connection to the device.

The provider also works with the main entry, to replace one driver and keep Expo's for the other, or to receive errors:

```tsx
<BrightZoneProvider onError={(error) => report(error)}>
```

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

How the code is laid out:

- `src/controller.ts` decides when to raise and when to restore. It knows nothing about React or the device, so it is tested directly.
- `src/screen.ts` connects a controller to the app going in and out of the background.
- `src/create.tsx` builds the hooks and components around a set of default drivers. `src/index.ts` gives it Expo's (`src/expo.ts`); `src/core.ts` gives it none.
- `src/qr.tsx` and `src/navigation.tsx` are optional entries, each with its own optional dependency.

Tests run against small stand-ins for the native modules, in `test/fakes`.

## License

MIT

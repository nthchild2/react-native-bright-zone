import path from "node:path";
import { defineConfig } from "vitest/config";

const fake = (name: string) => path.resolve(__dirname, "test/fakes", `${name}.ts`);

// The native modules cannot run in Node, so tests use small stand-ins for them.
export default defineConfig({
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
  },
  resolve: {
    alias: {
      "react-native": fake("react-native"),
      "expo-brightness": fake("expo-brightness"),
      "expo-keep-awake": fake("expo-keep-awake"),
      "react-native-qrcode-svg": fake("react-native-qrcode-svg"),
      "@react-navigation/native": fake("react-navigation-native"),
    },
  },
});

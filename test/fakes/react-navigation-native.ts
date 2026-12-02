// Stands in for @react-navigation/native in tests: a screen whose focus the test controls.
export const navigation = { focused: true };

export function useIsFocused() {
  return navigation.focused;
}

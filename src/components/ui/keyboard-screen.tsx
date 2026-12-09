import React, { forwardRef, useEffect, useState, type ComponentRef, type ReactNode } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  LayoutAnimation,
  Platform,
  ScrollView,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useHeaderHeight } from "expo-router/react-navigation";

import { useColors } from "@/hooks/use-colors";

const styles = StyleSheet.create({
  fill: { flex: 1 },
  grow: { flexGrow: 1 },
});

interface KeyboardScreenProps {
  children: ReactNode;
  /** Stays below the scrolling content, above the keyboard, such as an action bar. */
  footer?: ReactNode;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

/**
 * A screen with text fields under a stack header. The keyboard pushes the content up instead of covering it,
 * and the content scrolls only when it does not fit above the keyboard. Tapping outside a field closes the keyboard.
 */
export const KeyboardScreen = forwardRef<ComponentRef<typeof ScrollView>, KeyboardScreenProps>(
  ({ children, footer, contentContainerStyle }, ref) => {
    const headerHeight = useHeaderHeight();
    const colors = useColors();
    return (
      <KeyboardAvoidingView
        // Edge-to-edge stops Android from resizing the window for the keyboard, so pad on both platforms.
        behavior="padding"
        keyboardVerticalOffset={headerHeight}
        style={[styles.fill, { backgroundColor: colors.background }]}
      >
        <ScrollView
          ref={ref}
          contentContainerStyle={[styles.grow, contentContainerStyle]}
          keyboardShouldPersistTaps="handled"
          alwaysBounceVertical={false}
        >
          {children}
        </ScrollView>
        {footer}
      </KeyboardAvoidingView>
    );
  },
);

KeyboardScreen.displayName = "KeyboardScreen";

/**
 * The keyboard's height, 0 while it is closed. With `animateLayout`, the layout changes made on it move
 * along with the keyboard. Leave that off outside a screen: it animates every layout change on that frame.
 */
export function useKeyboardHeight({ animateLayout = false } = {}): number {
  const [height, setHeight] = useState(() => (Keyboard.isVisible() ? (Keyboard.metrics()?.height ?? 0) : 0));

  useEffect(() => {
    // iOS announces the keyboard before it moves, so the layout can move with it.
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const update = (next: number) => {
      if (animateLayout) LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setHeight(next);
    };
    const subscriptions = [
      Keyboard.addListener(showEvent, (event) => update(event.endCoordinates.height)),
      Keyboard.addListener(hideEvent, () => update(0)),
    ];
    return () => subscriptions.forEach((subscription) => subscription.remove());
  }, [animateLayout]);

  return height;
}

/** Whether the keyboard is open, for laying a screen out differently while it is. */
export function useKeyboardVisible(): boolean {
  return useKeyboardHeight({ animateLayout: true }) > 0;
}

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
        // Android resizes the window for the keyboard on its own.
        behavior={Platform.OS === "ios" ? "padding" : undefined}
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

/** Whether the keyboard is open. Layout changes made on it animate along with the keyboard. */
export function useKeyboardVisible(): boolean {
  const [isVisible, setIsVisible] = useState(Keyboard.isVisible());

  useEffect(() => {
    // iOS announces the keyboard before it moves, so the layout can move with it.
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const update = (visible: boolean) => () => {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setIsVisible(visible);
    };
    const subscriptions = [Keyboard.addListener(showEvent, update(true)), Keyboard.addListener(hideEvent, update(false))];
    return () => subscriptions.forEach((subscription) => subscription.remove());
  }, []);

  return isVisible;
}

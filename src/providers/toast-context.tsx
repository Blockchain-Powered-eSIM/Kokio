import React, { createContext, useContext, useEffect, useState } from 'react';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';
import { useColors } from "@/hooks/use-colors";
import { useKeyboardHeight } from "@/components/ui/keyboard-screen";

type MessageVariant = 'error' | 'info';

type ToastContextType = {
  showMessage: (message: string, variant?: MessageVariant) => void;
};

const ToastContext = createContext<ToastContextType>({
  showMessage: () => {},
});

// Errors need more time to read than a routine info confirmation.
const MESSAGE_DISPLAY_MS: Record<MessageVariant, number> = {
  error: 5000,
  info: 3000,
};

function MessageToast({ message, variant, onHide }: { message: string; variant: MessageVariant; onHide: () => void }) {
  const colors = useColors();
  const opacity = React.useMemo(() => new Animated.Value(0), []);

  useEffect(() => {
    Animated.sequence([
      Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.delay(MESSAGE_DISPLAY_MS[variant]),
      Animated.timing(opacity, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start(onHide);
  }, [onHide, opacity, variant]);

  const bg = variant === 'error' ? colors.destructive : colors.muted;

  return (
    <Animated.View style={[styles.messageToast, { backgroundColor: bg, opacity }]}>
      <Text style={styles.messageText}>{message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  messageToast: {
    marginHorizontal: 16,
    marginTop: 56,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  messageText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
});

type QueuedMessage = { message: string; variant: MessageVariant; key: number };

// Gap between an open keyboard and the toast.
const ABOVE_KEYBOARD_GAP = 16;

// Its own component, so only the toast re-renders when the keyboard moves, not everything under the provider.
function ToastOverlay({ toast, onHide }: { toast: QueuedMessage; onHide: () => void }) {
  const keyboardHeight = useKeyboardHeight();
  // Sits above an open keyboard, otherwise the keyboard would hide errors about what was just typed.
  // Android shrinks the window for the keyboard (adjustResize), so there 7% is already above it.
  const bottom = Platform.OS === 'ios' && keyboardHeight > 0 ? keyboardHeight + ABOVE_KEYBOARD_GAP : '7%';
  return (
    <View style={{ position: 'absolute', bottom, left: 0, right: 0, zIndex: 10000, pointerEvents: 'none' }}>
      <MessageToast key={toast.key} message={toast.message} variant={toast.variant} onHide={onHide} />
    </View>
  );
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [msgQueue, setMsgQueue] = useState<QueuedMessage[]>([]);
  const msgToast = msgQueue[0] ?? null;

  const showMessage = (message: string, variant: MessageVariant = 'error') => {
    setMsgQueue((queue) => [...queue, { message, variant, key: Date.now() }]);
  };

  const dequeueMessage = () => setMsgQueue((queue) => queue.slice(1));

  return (
    <ToastContext.Provider value={{ showMessage }}>
      {children}
      {msgToast && <ToastOverlay toast={msgToast} onHide={dequeueMessage} />}
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

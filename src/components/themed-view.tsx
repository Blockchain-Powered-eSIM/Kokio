import { View, type ViewProps } from 'react-native';

import { useColors } from '@/hooks/use-colors';
import { useTheme } from '@/providers/theme-context';

export type ThemedViewProps = ViewProps & {
  lightColor?: string;
  darkColor?: string;
};

export function ThemedView({ style, lightColor, darkColor, ...otherProps }: ThemedViewProps) {
  const { isDark } = useTheme();
  const colors = useColors();
  const backgroundColor = (isDark ? darkColor : lightColor) ?? colors.background;

  return <View style={[{ backgroundColor }, style]} {...otherProps} />;
}

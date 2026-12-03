import { Text, type TextProps } from 'react-native';
import { useColors } from '@/hooks/use-colors';
import { useTheme } from '@/providers/theme-context';
import { cn } from "./../lib/cn";

export type ThemedTextProps = TextProps & {
  children: React.ReactNode;
  variant?: "xsm" | "xsmb" | "sm" | "smb" | "normal" | "xl" | "xxl";
  className?: string;
  bold?: boolean;
  light?:boolean
  lightColor?: string;
  darkColor?: string;
};

export function ThemedText({
  children,
  variant,
  className,
  style,
  bold,
  light,
  lightColor,
  darkColor,
  ...rest
}: ThemedTextProps) {
  const { isDark } = useTheme();
  const colors = useColors();
  const color = (isDark ? darkColor : lightColor) ?? colors.text;

  return (
    <Text
      className={cn(
        `
        text-black
        text-base
        font-Lexend
        `,
        variant === "xsm" && "text-xs",
        variant === "xsmb" && "text-xs font-LexendSemiBold",
        variant === "sm" && "text-sm font-Lexend",
        variant === "smb" && "text-sm font-LexendSemiBold",
        variant === "xl" && "text-xl font-LexendSemiBold",
        variant === "xxl" && "text-2xl font-LexendSemiBold",
        bold && "font-LexendSemiBold",
        light && "font-LexendLight",
        className
      )}
      style={[{ color }, style]} 
      {...rest} 
    >
      {children}
    </Text>
  );
}

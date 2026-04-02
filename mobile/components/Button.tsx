import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { Colors, BorderRadius, FontSize, Spacing, Shadows } from '../constants/theme';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'outline' | 'danger' | 'success' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  icon?: React.ReactNode;
}

export default function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  style,
  textStyle,
  icon,
}: ButtonProps) {
  const buttonStyles = [
    styles.base,
    styles[`${variant}Button`],
    styles[`${size}Size`],
    disabled && styles.disabled,
    style,
  ];

  const textStyles = [
    styles.text,
    styles[`${variant}Text`],
    styles[`${size}Text`],
    disabled && styles.disabledText,
    textStyle,
  ];

  return (
    <TouchableOpacity
      style={buttonStyles}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === 'outline' || variant === 'ghost' ? Colors.black : Colors.black}
          size="small"
        />
      ) : (
        <>
          {icon}
          <Text style={textStyles}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },

  // Varyantlar
  primaryButton: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.lg,
    ...Shadows.md,
  },
  outlineButton: {
    backgroundColor: 'transparent',
    borderRadius: BorderRadius.lg,
    borderWidth: 2,
    borderColor: Colors.black,
  },
  dangerButton: {
    backgroundColor: Colors.danger,
    borderRadius: BorderRadius.lg,
    ...Shadows.md,
  },
  successButton: {
    backgroundColor: Colors.success,
    borderRadius: BorderRadius.lg,
    ...Shadows.md,
  },
  ghostButton: {
    backgroundColor: 'transparent',
  },

  // Boyutlar
  smSize: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  mdSize: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  lgSize: {
    paddingVertical: Spacing.lg - 4,
    paddingHorizontal: Spacing.xl,
  },

  // Metin
  text: {
    fontWeight: '700',
  },
  primaryText: {
    color: Colors.black,
  },
  outlineText: {
    color: Colors.black,
  },
  dangerText: {
    color: Colors.white,
  },
  successText: {
    color: Colors.white,
  },
  ghostText: {
    color: Colors.black,
  },

  smText: {
    fontSize: FontSize.sm,
  },
  mdText: {
    fontSize: FontSize.md,
  },
  lgText: {
    fontSize: FontSize.lg,
  },

  // Devre dışı
  disabled: {
    opacity: 0.5,
  },
  disabledText: {
    opacity: 0.7,
  },
});

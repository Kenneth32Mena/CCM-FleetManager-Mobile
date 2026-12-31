import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radii } from '../theme';

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  onPress,
  disabled = false,
  loading = false,
  style,
  fullWidth = false,
}) {
  const spinnerColor = variant === 'primary'
    ? colors.onPrimary
    : variant === 'danger'
      ? colors.onErrorContainer
      : colors.onSurface;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        styles.base,
        size === 'sm' ? styles.sm : styles.md,
        styles[variant],
        fullWidth && styles.fullWidth,
        (disabled || loading) && styles.disabled,
        style,
      ]}
    >
      <View style={styles.content}>
        {loading && <ActivityIndicator size="small" color={spinnerColor} style={styles.spinner} />}
        <Text
          style={[
            styles.text,
            size === 'sm' ? styles.textSm : styles.textMd,
            styles[`${variant}Text`],
          ]}
        >
          {loading ? 'Procesando...' : children}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  md: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  sm: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinner: {
    marginRight: 8,
  },
  text: {
    fontWeight: '600',
    textAlign: 'center',
  },
  textMd: {
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.1,
  },
  textSm: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.2,
  },
  primary: {
    backgroundColor: colors.primary,
  },
  primaryText: {
    color: colors.onPrimary,
  },
  secondary: {
    backgroundColor: colors.surfaceHigh,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  secondaryText: {
    color: colors.onSurface,
  },
  danger: {
    backgroundColor: colors.errorContainer,
    borderWidth: 1,
    borderColor: colors.errorBorder,
  },
  dangerText: {
    color: colors.onErrorContainer,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  ghostText: {
    color: colors.primary,
  },
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.55,
  },
});

import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radii } from '../theme';

export default function Card({ children, style, compact = false, low = false }) {
  return (
    <View
      style={[
        styles.card,
        low && styles.low,
        compact && styles.compact,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainer,
    padding: 16,
  },
  low: {
    backgroundColor: colors.surfaceLow,
  },
  compact: {
    padding: 12,
  },
});

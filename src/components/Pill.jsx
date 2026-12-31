import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radii } from '../theme';

export default function Pill({ active = true, variant, children, style }) {
  const resolved = variant || (active ? 'active' : 'inactive');
  const showDot = resolved === 'active' || resolved === 'warning' || resolved === 'info';

  return (
    <View
      style={[
        styles.pill,
        resolved === 'active' && styles.active,
        resolved === 'warning' && styles.warning,
        resolved === 'info' && styles.info,
        resolved === 'inactive' && styles.inactive,
        style,
      ]}
    >
      {showDot && (
        <View
          style={[
            styles.dot,
            resolved === 'active'
              ? styles.dotActive
              : resolved === 'warning'
                ? styles.dotWarning
                : styles.dotInfo,
          ]}
        />
      )}
      <Text
        style={[
          styles.text,
          resolved === 'active' && styles.activeText,
          resolved === 'warning' && styles.warningText,
          resolved === 'info' && styles.infoText,
          resolved === 'inactive' && styles.inactiveText,
        ]}
      >
        {children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: radii.full,
    paddingHorizontal: 9,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    backgroundColor: colors.secondary,
  },
  dotWarning: {
    backgroundColor: colors.tertiary,
  },
  dotInfo: {
    backgroundColor: colors.primary,
  },
  active: {
    borderWidth: 1,
    borderColor: colors.secondaryBorder,
    backgroundColor: colors.secondaryBg,
  },
  warning: {
    borderWidth: 1,
    borderColor: colors.tertiaryBorder,
    backgroundColor: colors.tertiaryBg,
  },
  info: {
    borderWidth: 1,
    borderColor: colors.primaryBorderSoft,
    backgroundColor: colors.primaryBg,
  },
  inactive: {
    backgroundColor: colors.errorContainer,
  },
  text: {
    fontSize: 12,
    lineHeight: 14,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  activeText: {
    color: colors.secondary,
  },
  warningText: {
    color: colors.tertiary,
  },
  infoText: {
    color: colors.primary,
  },
  inactiveText: {
    color: colors.onErrorContainer,
  },
});

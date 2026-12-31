import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, radii } from '../theme';

export default function Field({
  label,
  labelRight,
  rightElement,
  hint,
  error,
  style,
  inputStyle,
  required = false,
  ...inputProps
}) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.wrapper, style]}>
      {(label || labelRight) && (
        <View style={styles.labelRow}>
          {label ? <Text style={styles.label}>{label}</Text> : <View />}
          {labelRight}
        </View>
      )}
      <View
        style={[
          styles.inputContainer,
          focused && styles.inputFocused,
          inputProps.multiline && styles.multilineContainer,
        ]}
      >
        <TextInput
          placeholderTextColor={colors.outline}
          {...inputProps}
          style={[
            styles.input,
            rightElement && styles.inputWithRight,
            inputProps.multiline && styles.multiline,
            inputStyle,
          ]}
          onFocus={(event) => {
            setFocused(true);
            inputProps.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            inputProps.onBlur?.(event);
          }}
        />
        {rightElement && <View style={styles.rightSlot}>{rightElement}</View>}
      </View>
      {hint && !error && <Text style={styles.hint}>{hint}</Text>}
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    marginBottom: 14,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
    letterSpacing: 0.2,
    color: colors.onSurface,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLowest,
    minHeight: 46,
  },
  inputFocused: {
    borderColor: colors.primary,
  },
  multilineContainer: {
    alignItems: 'flex-start',
  },
  input: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    lineHeight: 20,
    color: colors.onSurface,
  },
  inputWithRight: {
    paddingRight: 4,
  },
  rightSlot: {
    paddingRight: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  multiline: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  hint: {
    marginTop: 4,
    fontSize: 12,
    lineHeight: 16,
    color: colors.onSurfaceVariant,
  },
  error: {
    marginTop: 4,
    fontSize: 12,
    lineHeight: 16,
    color: colors.error,
  },
});

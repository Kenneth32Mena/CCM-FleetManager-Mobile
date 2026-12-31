import React, { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radii } from '../theme';

export default function Select({ label, value, onChange, options = [], placeholder = 'Seleccionar', style }) {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => String(option.value) === String(value));

  function choose(option) {
    setOpen(false);
    onChange?.(option.value);
  }

  return (
    <View style={[styles.wrapper, style]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <TouchableOpacity activeOpacity={0.8} style={styles.trigger} onPress={() => setOpen(true)}>
        <Text style={[styles.value, !selected && styles.placeholder]} numberOfLines={1}>
          {selected ? selected.label : placeholder}
        </Text>
        <Text style={styles.chevron}>▾</Text>
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.panel} onPress={() => {}}>
            <Text style={styles.panelTitle} numberOfLines={1}>{label || placeholder}</Text>
            <FlatList
              data={[{ value: '', label: placeholder }, ...options]}
              keyExtractor={(item, idx) => `${String(item.value)}-${idx}`}
              style={styles.list}
              renderItem={({ item }) => {
                const active = String(item.value) === String(value);
                return (
                  <TouchableOpacity
                    activeOpacity={0.75}
                    style={[styles.option, active && styles.optionActive]}
                    onPress={() => choose(item)}
                  >
                    <Text style={[styles.optionText, active && styles.optionTextActive]} numberOfLines={1}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
    letterSpacing: 0.2,
    color: colors.onSurface,
    marginBottom: 6,
  },
  trigger: {
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLowest,
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 46,
  },
  value: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: colors.onSurface,
  },
  placeholder: {
    color: colors.outline,
  },
  chevron: {
    marginLeft: 10,
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  backdrop: {
    flex: 1,
    backgroundColor: colors.backdrop,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  panel: {
    width: '100%',
    maxWidth: 380,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainer,
    padding: 16,
  },
  panelTitle: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 14,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.primary,
    marginBottom: 12,
  },
  list: {
    maxHeight: 360,
  },
  option: {
    borderRadius: radii.sm,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 4,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  optionActive: {
    backgroundColor: colors.surfaceHigh,
    borderColor: colors.primary,
  },
  optionText: {
    fontSize: 14,
    color: colors.onSurfaceVariant,
  },
  optionTextActive: {
    color: colors.primary,
    fontWeight: '600',
  },
});

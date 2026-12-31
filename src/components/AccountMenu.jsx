import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radii, shortUserName } from '../theme';

function initial(email) {
  return (email || '?').trim().charAt(0).toUpperCase() || '?';
}

export default function AccountMenu({ email, onOpenAccount, onSignOut, directPress = false }) {
  const [open, setOpen] = useState(false);

  function run(action) {
    setOpen(false);
    action?.();
  }

  function handlePress() {
    if (directPress) {
      onOpenAccount?.();
      return;
    }
    setOpen(true);
  }

  return (
    <>
      <TouchableOpacity
        activeOpacity={0.8}
        style={styles.button}
        onPress={handlePress}
        accessibilityLabel={`Cuenta de ${email}`}
      >
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initial(email)}</Text>
        </View>
        <Text style={styles.name} numberOfLines={1}>{shortUserName(email)}</Text>
      </TouchableOpacity>

      {!directPress && (
        <Modal visible={open} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setOpen(false)}>
          <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
            <Pressable style={styles.panel} onPress={() => {}}>
              <Text style={styles.header} numberOfLines={1}>{email}</Text>
              <TouchableOpacity style={styles.item} onPress={() => run(onOpenAccount)}>
                <Text style={styles.itemText}>Cuenta</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.item} onPress={() => run(onSignOut)}>
                <Text style={[styles.itemText, styles.itemDanger]}>Cerrar sesión</Text>
              </TouchableOpacity>
            </Pressable>
          </Pressable>
        </Modal>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainer,
    paddingVertical: 4,
    paddingLeft: 4,
    paddingRight: 10,
  },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.onPrimary,
  },
  name: {
    maxWidth: 110,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
    letterSpacing: 0.2,
    color: colors.onSurface,
  },
  backdrop: {
    flex: 1,
    backgroundColor: colors.backdrop,
  },
  panel: {
    position: 'absolute',
    top: 64,
    right: 16,
    width: 250,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainer,
    overflow: 'hidden',
  },
  header: {
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 12,
    fontWeight: '600',
    color: colors.onSurface,
  },
  item: {
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  itemText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.onSurface,
  },
  itemDanger: {
    color: colors.error,
  },
});

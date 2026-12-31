import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { supabase } from '../lib/supabase';
import { colors, monoFont, radii } from '../theme';
import AppModal from './Modal';
import Field from './Field';
import Button from './Button';

export default function AccountModal({ user, role = 'Administrador', onClose }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    setError('');
    setMessage('');
    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (password !== confirm) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    setSubmitting(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError(updateError.message);
        return;
      }
      setPassword('');
      setConfirm('');
      setMessage('Contraseña actualizada correctamente.');
    } catch (updateException) {
      setError(`No se pudo cambiar la contraseña: ${updateException.message}`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppModal visible onClose={onClose} eyebrow="Mi cuenta" title="Cuenta" maxWidth={420}>
      <View style={styles.info}>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Usuario</Text>
          <Text style={styles.infoValueMono} numberOfLines={1}>{user?.email}</Text>
        </View>
        <View style={[styles.infoRow, styles.infoRowLast]}>
          <Text style={styles.infoLabel}>Rol</Text>
          <Text style={styles.infoRole}>{role}</Text>
        </View>
      </View>

      <Text style={styles.sectionEyebrow}>Cambiar contraseña</Text>
      <Field
        label="Nueva contraseña"
        value={password}
        onChangeText={setPassword}
        placeholder="Mínimo 6 caracteres"
        secureTextEntry
        required
      />
      <Field
        label="Confirmar contraseña"
        value={confirm}
        onChangeText={setConfirm}
        placeholder="Repite la contraseña"
        secureTextEntry
        required
      />

      {error !== '' && <Text style={[styles.alert, styles.alertError]}>{error}</Text>}
      {message !== '' && <Text style={[styles.alert, styles.alertSuccess]}>{message}</Text>}

      <View style={styles.actions}>
        <Button variant="secondary" onPress={onClose} style={styles.actionButton}>Cerrar</Button>
        <Button
          variant="primary"
          onPress={submit}
          loading={submitting}
          disabled={!password || !confirm}
          style={styles.actionButton}
        >
          Guardar contraseña
        </Button>
      </View>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  info: {
    marginBottom: 20,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLow,
    paddingHorizontal: 14,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
    paddingVertical: 12,
  },
  infoRowLast: {
    borderBottomWidth: 0,
  },
  infoLabel: {
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
  infoValueMono: {
    flexShrink: 1,
    fontFamily: monoFont,
    fontSize: 12,
    fontWeight: '500',
    color: colors.onSurface,
    textAlign: 'right',
  },
  infoRole: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.secondary,
  },
  sectionEyebrow: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.primary,
    marginBottom: 12,
  },
  alert: {
    borderRadius: radii.sm,
    borderWidth: 1,
    padding: 12,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 12,
  },
  alertError: {
    backgroundColor: colors.errorContainer,
    borderColor: colors.errorBorder,
    color: colors.onErrorContainer,
  },
  alertSuccess: {
    backgroundColor: colors.secondaryBg,
    borderColor: colors.secondaryBorder,
    color: colors.secondary,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 8,
  },
  actionButton: {
    flex: 1,
  },
});

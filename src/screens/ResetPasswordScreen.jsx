import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from '../lib/supabase';
import { colors, radii, typography } from '../theme';
import Button from '../components/Button';
import Field from '../components/Field';

export default function ResetPasswordScreen({ onDone, onCancel }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
      setMessage('Contraseña actualizada correctamente.');
      onDone();
    } catch (updateException) {
      setError(`No se pudo restablecer la contraseña: ${updateException.message}`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <View style={styles.headingBlock}>
              <Text style={typography.eyebrow}>CCM FleetManager</Text>
              <Text style={typography.headlineLg}>Restablecer contraseña</Text>
              <Text style={styles.subtitle}>Ingresa tu nueva contraseña para recuperar el acceso.</Text>
            </View>

            {error !== '' && <Text style={[styles.alert, styles.alertError]}>{error}</Text>}
            {message !== '' && <Text style={[styles.alert, styles.alertSuccess]}>{message}</Text>}

            <View>
              <Field
                label="Nueva contraseña"
                value={password}
                onChangeText={setPassword}
                placeholder="Mínimo 6 caracteres"
                secureTextEntry={!showPassword}
                rightElement={(
                  <TouchableOpacity
                    style={styles.toggleBtn}
                    onPress={() => setShowPassword((current) => !current)}
                  >
                    <Text style={styles.toggleBtnText}>{showPassword ? 'Ocultar' : 'Ver'}</Text>
                  </TouchableOpacity>
                )}
                required
              />
              <Field
                label="Confirmar contraseña"
                value={confirm}
                onChangeText={setConfirm}
                placeholder="Repite tu contraseña"
                secureTextEntry={!showPassword}
                required
              />

              <Button variant="primary" onPress={submit} loading={submitting} fullWidth style={styles.submit}>
                Guardar contraseña
              </Button>
            </View>

            <View style={styles.footer}>
              <TouchableOpacity onPress={onCancel}>
                <Text style={styles.footerLink}>Cancelar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainer,
    padding: 20,
    gap: 20,
  },
  headingBlock: {
    gap: 4,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.onSurfaceVariant,
  },
  toggleBtn: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  toggleBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  alert: {
    borderRadius: radii.sm,
    borderWidth: 1,
    padding: 12,
    fontSize: 13,
    fontWeight: '600',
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
  submit: {
    marginTop: 4,
  },
  footer: {
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    paddingTop: 14,
  },
  footerLink: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
});

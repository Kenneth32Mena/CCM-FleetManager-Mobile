import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from '../lib/supabase';
import { colors, radii, typography } from '../theme';
import Button from '../components/Button';
import Field from '../components/Field';

function BrandMark() {
  return (
    <View style={styles.brandBox}>
      <View style={styles.busBody}>
        <View style={styles.busWindow} />
        <View style={styles.busLights}>
          <View style={styles.busLight} />
          <View style={styles.busLight} />
        </View>
      </View>
    </View>
  );
}

export default function AuthScreen({ onAuthenticated, notice = '', onNoticeShown }) {
  const [view, setView] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function switchView(nextView) {
    setView(nextView);
    setError('');
    setMessage('');
  }

  async function submit() {
    setError('');
    setMessage('');
    setSubmitting(true);

    try {
      if (view === 'forgot') {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email);
        if (resetError) {
          setError(resetError.message);
          return;
        }
        setMessage('Te enviamos un correo con el enlace para restablecer tu contraseña.');
        return;
      }

      const response = view === 'register'
        ? await supabase.auth.signUp({ email, password })
        : await supabase.auth.signInWithPassword({ email, password });

      if (response.error) {
        setError(response.error.message);
        return;
      }

      if (view === 'register' && !response.data.session) {
        setMessage('Cuenta creada. Revisa tu correo para confirmar el acceso.');
        return;
      }

      if (!response.data.user) {
        setError('Supabase no devolvió una sesión válida.');
        return;
      }

      onNoticeShown?.();
      onAuthenticated(response.data.user);
    } catch (authError) {
      setError(`No se pudo completar la operación: ${authError.message}`);
    } finally {
      setSubmitting(false);
    }
  }

  const heading = view === 'register' ? 'Crear cuenta' : view === 'forgot' ? 'Recuperar contraseña' : 'Iniciar sesión';
  const subtitle = view === 'forgot'
    ? 'Te enviaremos un enlace para restablecer tu contraseña.'
    : 'Accede al control operativo de la flota escolar.';

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <View style={styles.brandRow}>
              <BrandMark />
              <Text style={typography.eyebrow}>CCM FleetManager</Text>
            </View>

            <View style={styles.headingBlock}>
              <Text style={typography.headlineLg}>{heading}</Text>
              <Text style={styles.subtitle}>{subtitle}</Text>
            </View>

            {notice !== '' && <Text style={[styles.alert, styles.alertWarn]}>{notice}</Text>}
            {error !== '' && <Text style={[styles.alert, styles.alertError]}>{error}</Text>}
            {message !== '' && <Text style={[styles.alert, styles.alertSuccess]}>{message}</Text>}

            <View style={styles.form}>
              <Field
                label="Correo electrónico"
                value={email}
                onChangeText={setEmail}
                placeholder="operador@ccmflota.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                required
              />

              {view !== 'forgot' && (
                <Field
                  label="Contraseña"
                  labelRight={view === 'login' ? (
                    <TouchableOpacity onPress={() => switchView('forgot')}>
                      <Text style={styles.forgotLink}>¿Olvidaste tu contraseña?</Text>
                    </TouchableOpacity>
                  ) : null}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Ingresa tu contraseña"
                  secureTextEntry={!showPassword}
                  rightElement={(
                    <TouchableOpacity
                      style={styles.toggleBtn}
                      onPress={() => setShowPassword((current) => !current)}
                      accessibilityLabel={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    >
                      <Text style={styles.toggleBtnText}>{showPassword ? 'Ocultar' : 'Ver'}</Text>
                    </TouchableOpacity>
                  )}
                  required
                />
              )}

              <Button variant="primary" onPress={submit} loading={submitting} fullWidth style={styles.submit}>
                {view === 'register' ? 'Crear cuenta' : view === 'forgot' ? 'Enviar enlace' : 'Entrar'}
              </Button>
            </View>

            <View style={styles.footer}>
              {view === 'forgot' ? (
                <TouchableOpacity onPress={() => switchView('login')}>
                  <Text style={styles.footerLink}>Volver a iniciar sesión</Text>
                </TouchableOpacity>
              ) : (
                <>
                  <Text style={styles.footerLabel}>
                    {view === 'register' ? '¿Ya tienes cuenta?' : '¿Nuevo operador?'}
                  </Text>
                  <TouchableOpacity onPress={() => switchView(view === 'register' ? 'login' : 'register')}>
                    <Text style={styles.footerLink}>
                      {view === 'register' ? 'Iniciar sesión' : 'Crear una cuenta'}
                    </Text>
                  </TouchableOpacity>
                </>
              )}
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
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandBox: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.primaryBorderSoft,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  busBody: {
    width: 18,
    height: 16,
    borderRadius: 4,
    borderWidth: 1.8,
    borderColor: colors.primary,
    padding: 2,
    justifyContent: 'space-between',
  },
  busWindow: {
    height: 6,
    borderRadius: 1.5,
    backgroundColor: colors.primary,
    opacity: 0.75,
  },
  busLights: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 1,
  },
  busLight: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: colors.primary,
  },
  headingBlock: {
    gap: 4,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.onSurfaceVariant,
  },
  form: {
    gap: 2,
  },
  forgotLink: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  toggleBtn: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: radii.xs,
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
    lineHeight: 18,
    fontWeight: '600',
  },
  alertWarn: {
    backgroundColor: colors.tertiaryBg,
    borderColor: colors.tertiaryBorder,
    color: colors.tertiary,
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    paddingTop: 14,
  },
  footerLabel: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  footerLink: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
});

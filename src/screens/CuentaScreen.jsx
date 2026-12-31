import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from '../lib/supabase';
import { api } from '../lib/api';
import { colors, monoFont, radii, typography } from '../theme';
import AppModal from '../components/Modal';
import Button from '../components/Button';
import Card from '../components/Card';
import Field from '../components/Field';

export default function CuentaScreen({
  user,
  role = 'Administrador',
  conductors,
  setConductors,
  routes,
  setRoutes,
  onSignOut,
}) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [pwdError, setPwdError] = useState('');
  const [pwdMessage, setPwdMessage] = useState('');
  const [pwdSubmitting, setPwdSubmitting] = useState(false);

  const [catalogError, setCatalogError] = useState('');
  const [catalogModal, setCatalogModal] = useState(null);
  const [catalogForm, setCatalogForm] = useState({ name: '', phone: '', kilometersPerDay: '0' });
  const [deactivateAction, setDeactivateAction] = useState(null);
  const [catalogSubmitting, setCatalogSubmitting] = useState(false);

  async function submitPassword() {
    setPwdError('');
    setPwdMessage('');
    if (password.length < 6) {
      setPwdError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (password !== confirm) {
      setPwdError('Las contraseñas no coinciden.');
      return;
    }
    setPwdSubmitting(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setPwdError(updateError.message);
        return;
      }
      setPassword('');
      setConfirm('');
      setPwdMessage('Contraseña actualizada correctamente.');
    } catch (updateException) {
      setPwdError(`No se pudo cambiar la contraseña: ${updateException.message}`);
    } finally {
      setPwdSubmitting(false);
    }
  }

  function openConductorForm(conductor = null) {
    setCatalogError('');
    setCatalogModal({ type: 'conductor', id: conductor?.id || null });
    setCatalogForm({
      name: conductor?.name || '',
      phone: conductor?.phone || '',
      kilometersPerDay: '0',
    });
  }

  function openRouteForm(route = null) {
    setCatalogError('');
    setCatalogModal({ type: 'route', id: route?.id || null });
    setCatalogForm({
      name: route?.name || '',
      phone: '',
      kilometersPerDay: String(route?.kilometersPerDay ?? '0'),
    });
  }

  async function saveCatalog() {
    setCatalogError('');
    if (!catalogForm.name.trim()) {
      setCatalogError('El nombre es obligatorio.');
      return;
    }
    setCatalogSubmitting(true);
    try {
      if (catalogModal.type === 'conductor') {
        const payload = { name: catalogForm.name.trim(), phone: catalogForm.phone.trim() || null };
        const saved = catalogModal.id
          ? await api.updateConductor(catalogModal.id, payload)
          : await api.createConductor(payload);
        setConductors((current) => {
          const next = catalogModal.id
            ? current.map((item) => (String(item.id) === String(saved.id) ? saved : item))
            : [...current, saved];
          return next.sort((a, b) => a.name.localeCompare(b.name));
        });
      } else {
        const payload = {
          name: catalogForm.name.trim(),
          kilometersPerDay: Number(catalogForm.kilometersPerDay),
        };
        const saved = catalogModal.id
          ? await api.updateRoute(catalogModal.id, payload)
          : await api.createRoute(payload);
        setRoutes((current) => {
          const next = catalogModal.id
            ? current.map((item) => (String(item.id) === String(saved.id) ? saved : item))
            : [...current, saved];
          return next.sort((a, b) => a.name.localeCompare(b.name));
        });
      }
      setCatalogModal(null);
    } catch (saveError) {
      setCatalogError(`No se pudo guardar el catálogo: ${saveError.message}`);
    } finally {
      setCatalogSubmitting(false);
    }
  }

  async function confirmDeactivate() {
    const { catalogType, item, label } = deactivateAction;
    setCatalogError('');
    setCatalogSubmitting(true);
    try {
      if (catalogType === 'conductor') {
        await api.deleteConductor(item.id);
        setConductors((current) => current.filter((entry) => String(entry.id) !== String(item.id)));
      } else {
        await api.deleteRoute(item.id);
        setRoutes((current) => current.filter((entry) => String(entry.id) !== String(item.id)));
      }
      setDeactivateAction(null);
    } catch (err) {
      setCatalogError(`No se pudo desactivar ${label}: ${err.message}`);
    } finally {
      setCatalogSubmitting(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <Text style={typography.eyebrow}>CCM FleetManager</Text>
        <Text style={typography.headlineLg}>Cuenta</Text>
      </View>

      <Card style={styles.sectionCard}>
        <View style={styles.infoBox}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Usuario</Text>
            <Text style={styles.infoValueMono} numberOfLines={1}>{user?.email}</Text>
          </View>
          <View style={[styles.infoRow, styles.infoRowLast]}>
            <Text style={styles.infoLabel}>Rol</Text>
            <Text style={styles.infoRole}>{role}</Text>
          </View>
        </View>

        <Text style={styles.subEyebrow}>Cambiar contraseña</Text>
        <Field
          label="Nueva contraseña"
          value={password}
          onChangeText={setPassword}
          placeholder="Mínimo 6 caracteres"
          secureTextEntry
        />
        <Field
          label="Confirmar contraseña"
          value={confirm}
          onChangeText={setConfirm}
          placeholder="Repite la contraseña"
          secureTextEntry
        />

        {pwdError !== '' && <Text style={[styles.alert, styles.alertError]}>{pwdError}</Text>}
        {pwdMessage !== '' && <Text style={[styles.alert, styles.alertSuccess]}>{pwdMessage}</Text>}

        <Button
          variant="primary"
          onPress={submitPassword}
          loading={pwdSubmitting}
          disabled={!password || !confirm}
          fullWidth
        >
          Guardar contraseña
        </Button>

        <View style={styles.signOutBlock}>
          <Button variant="danger" onPress={onSignOut} fullWidth>
            Cerrar sesión
          </Button>
        </View>
      </Card>

      <View style={styles.catalogHeader}>
        <View>
          <Text style={typography.eyebrow}>Catálogos operativos</Text>
          <Text style={typography.headlineMd}>Conductores y rutas</Text>
        </View>
      </View>

      {catalogError !== '' && <Text style={[styles.alert, styles.alertError, styles.mb12]}>{catalogError}</Text>}

      <Card style={styles.sectionCard}>
        <View style={styles.cardHeader}>
          <View style={styles.titleWithBadge}>
            <Text style={typography.titleLg}>Conductores activos</Text>
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{conductors.length}</Text>
            </View>
          </View>
          <Button variant="secondary" size="sm" onPress={() => openConductorForm()}>+ Nuevo</Button>
        </View>

        {conductors.length === 0 ? (
          <Text style={styles.emptyText}>No hay conductores registrados.</Text>
        ) : (
          conductors.map((conductor, index) => (
            <View
              key={conductor.id}
              style={[styles.catalogRow, index > 0 && styles.catalogRowBorder]}
            >
              <View style={styles.catalogInfo}>
                <Text style={styles.catalogName}>{conductor.name}</Text>
                <Text style={styles.catalogMetaMono}>{conductor.phone || 'Sin teléfono registrado'}</Text>
              </View>
              <View style={styles.catalogActions}>
                <TouchableOpacity
                  style={styles.rowBtnSecondary}
                  onPress={() => openConductorForm(conductor)}
                >
                  <Text style={styles.rowBtnSecondaryText}>Editar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.rowBtnDanger}
                  onPress={() => setDeactivateAction({ catalogType: 'conductor', item: conductor, label: 'conductor' })}
                >
                  <Text style={styles.rowBtnDangerText}>Desactivar</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </Card>

      <Card style={styles.sectionCard}>
        <View style={styles.cardHeader}>
          <View style={styles.titleWithBadge}>
            <Text style={typography.titleLg}>Rutas activas</Text>
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{routes.length}</Text>
            </View>
          </View>
          <Button variant="primary" size="sm" onPress={() => openRouteForm()}>+ Nueva</Button>
        </View>

        {routes.length === 0 ? (
          <Text style={styles.emptyText}>No hay rutas registradas.</Text>
        ) : (
          routes.map((route, index) => {
            const kmPerDay = Number(route.kilometersPerDay || 0);
            return (
              <View
                key={route.id}
                style={[styles.catalogRow, index > 0 && styles.catalogRowBorder]}
              >
                <View style={styles.catalogInfo}>
                  <Text style={styles.catalogName}>{route.name}</Text>
                  <Text style={[styles.catalogMetaMono, kmPerDay > 0 && styles.textSecondary]}>
                    {kmPerDay.toFixed(2)} km por día
                  </Text>
                </View>
                <View style={styles.catalogActions}>
                  <TouchableOpacity
                    style={styles.rowBtnSecondary}
                    onPress={() => openRouteForm(route)}
                  >
                    <Text style={styles.rowBtnSecondaryText}>Editar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.rowBtnDanger}
                    onPress={() => setDeactivateAction({ catalogType: 'route', item: route, label: 'ruta' })}
                  >
                    <Text style={styles.rowBtnDangerText}>Desactivar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </Card>

      <AppModal
        visible={Boolean(catalogModal)}
        onClose={() => setCatalogModal(null)}
        eyebrow={catalogModal?.id ? 'Editar catálogo' : 'Nuevo registro'}
        title={catalogModal?.type === 'conductor' ? 'Conductor' : 'Ruta fija'}
      >
        <Field
          label="Nombre"
          value={catalogForm.name}
          onChangeText={(value) => setCatalogForm((current) => ({ ...current, name: value }))}
          placeholder={catalogModal?.type === 'conductor' ? 'Nombre completo' : 'Ej. Centro - Norte'}
          required
        />
        {catalogModal?.type === 'conductor' ? (
          <Field
            label="Teléfono"
            value={catalogForm.phone}
            onChangeText={(value) => setCatalogForm((current) => ({ ...current, phone: value }))}
            placeholder="8888-8888"
            keyboardType="phone-pad"
          />
        ) : (
          <Field
            label="Kilómetros por día"
            value={catalogForm.kilometersPerDay}
            onChangeText={(value) => setCatalogForm((current) => ({ ...current, kilometersPerDay: value }))}
            keyboardType="numeric"
            required
          />
        )}
        {catalogError !== '' && <Text style={[styles.alert, styles.alertError]}>{catalogError}</Text>}
        <View style={styles.modalActions}>
          <Button variant="secondary" onPress={() => setCatalogModal(null)} style={styles.flexBtn}>Cancelar</Button>
          <Button variant="primary" onPress={saveCatalog} loading={catalogSubmitting} style={styles.flexBtn}>
            {catalogModal?.id ? 'Guardar cambios' : 'Crear registro'}
          </Button>
        </View>
      </AppModal>

      <AppModal
        visible={Boolean(deactivateAction)}
        onClose={() => setDeactivateAction(null)}
        eyebrow="Confirmar acción"
        title="Desactivar registro"
      >
        <Text style={styles.modalText}>
          ¿Desactivar {deactivateAction?.label} "{deactivateAction?.item?.name}"? Ya no aparecerá para nuevas asignaciones.
        </Text>
        <View style={styles.modalActions}>
          <Button variant="secondary" onPress={() => setDeactivateAction(null)} style={styles.flexBtn}>Cancelar</Button>
          <Button variant="danger" onPress={confirmDeactivate} loading={catalogSubmitting} style={styles.flexBtn}>
            Confirmar
          </Button>
        </View>
      </AppModal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 24,
    gap: 16,
  },
  header: {
    gap: 4,
    marginBottom: 4,
  },
  sectionCard: {
    gap: 12,
  },
  infoBox: {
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
  subEyebrow: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.primary,
  },
  signOutBlock: {
    marginTop: 4,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
  },
  catalogHeader: {
    marginTop: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
  },
  titleWithBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  countBadge: {
    borderRadius: radii.full,
    backgroundColor: colors.surfaceHigh,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  countBadgeText: {
    fontFamily: monoFont,
    fontSize: 12,
    fontWeight: '500',
    color: colors.onSurfaceVariant,
    fontVariant: ['tabular-nums'],
  },
  catalogRow: {
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    flexWrap: 'wrap',
  },
  catalogRowBorder: {
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
  },
  catalogInfo: {
    flex: 1,
    minWidth: 150,
    gap: 2,
  },
  catalogName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.onSurface,
  },
  catalogMetaMono: {
    fontFamily: monoFont,
    fontSize: 12,
    color: colors.onSurfaceVariant,
    fontVariant: ['tabular-nums'],
  },
  textSecondary: {
    color: colors.secondary,
  },
  catalogActions: {
    flexDirection: 'row',
    gap: 8,
  },
  rowBtnSecondary: {
    borderRadius: radii.xs,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceHigh,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  rowBtnSecondaryText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.onSurface,
  },
  rowBtnDanger: {
    borderRadius: radii.xs,
    backgroundColor: colors.errorContainer,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  rowBtnDangerText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.onErrorContainer,
  },
  emptyText: {
    fontSize: 14,
    color: colors.onSurfaceVariant,
    paddingVertical: 6,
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
  mb12: {
    marginBottom: 4,
  },
  modalText: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.onSurfaceVariant,
    marginBottom: 16,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  flexBtn: {
    flex: 1,
  },
});

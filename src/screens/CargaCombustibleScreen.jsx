import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { api } from '../lib/api';
import { colors, formatMileage, formatMoney, monoFont, radii, typography } from '../theme';
import { formatDate, needsMileageUpdate, originLabel, optionalNumber } from '../utils/format';
import AccountMenu from '../components/AccountMenu';
import AppModal from '../components/Modal';
import Button from '../components/Button';
import Field from '../components/Field';
import Select from '../components/Select';

const emptyForm = { vehicleId: '', amount: '' };
const emptyFleetEntry = { vehicleId: '', pumpPrevious: '', pumpCurrent: '' };

function FuelGlyph({ tint = colors.secondary }) {
  return (
    <View style={styles.fuelGlyphWrap}>
      <View style={[styles.fuelGlyphBody, { borderColor: tint }]}>
        <View style={[styles.fuelGlyphTop, { backgroundColor: tint }]} />
      </View>
      <View style={[styles.fuelGlyphHose, { borderColor: tint }]} />
    </View>
  );
}

export default function CargaCombustibleScreen({
  user,
  vehicles,
  routes = [],
  onRequestMileageUpdate,
  onFuelChanged,
  onOpenAccount,
}) {
  const activeVehicles = vehicles.filter((vehicle) => vehicle.active !== false);
  const pendingVehicles = vehicles.filter((vehicle) => needsMileageUpdate(vehicle, routes));
  const [form, setForm] = useState(emptyForm);
  const [mode, setMode] = useState('individual');
  const [fleetEntries, setFleetEntries] = useState([]);
  const [records, setRecords] = useState([]);
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [error, setError] = useState('');
  const [modalError, setModalError] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [fuelAction, setFuelAction] = useState(null);
  const [fuelForm, setFuelForm] = useState({ amount: '', date: '' });
  const [fuelSubmitting, setFuelSubmitting] = useState(false);

  const loadRecords = useCallback(async () => {
    try {
      setRecords(await api.listFuelRecords());
    } catch (loadError) {
      setError(loadError.message);
    }
  }, []);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const summary = useMemo(() => {
    const totalSpent = records.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const perfItems = records.filter((item) => item.kilometersPerLiter != null && Number.isFinite(Number(item.kilometersPerLiter)));
    const avgPerformance = perfItems.length
      ? perfItems.reduce((sum, item) => sum + Number(item.kilometersPerLiter), 0) / perfItems.length
      : null;
    return { totalSpent, avgPerformance };
  }, [records]);

  function openRegisterModal() {
    setModalError('');
    setError('');
    setMessage('');
    setIsRegisterOpen(true);
  }

  function closeRegisterModal() {
    setIsRegisterOpen(false);
    setModalError('');
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setModalError('');
  }

  function addFleetEntry() {
    setFleetEntries((current) => [...current, {
      ...emptyFleetEntry,
      pumpPrevious: current.at(-1)?.pumpCurrent || '',
    }]);
  }

  function updateFleetEntry(index, key, value) {
    setFleetEntries((current) => {
      const next = current.map((entry, entryIndex) => (
        entryIndex === index ? { ...entry, [key]: value } : entry
      ));
      if (key === 'pumpCurrent' && next[index + 1]) {
        next[index + 1] = { ...next[index + 1], pumpPrevious: value };
      }
      return next;
    });
  }

  function removeFleetEntry(index) {
    setFleetEntries((current) => {
      const next = current.filter((_, entryIndex) => entryIndex !== index);
      if (index > 0 && next[index]) {
        next[index] = { ...next[index], pumpPrevious: next[index - 1].pumpCurrent || '' };
      }
      return next;
    });
  }

  function openFuelEdit(record) {
    const date = new Date(record.date);
    const pad = (value) => String(value).padStart(2, '0');
    const dateText = Number.isNaN(date.getTime())
      ? ''
      : `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    setFuelForm({ amount: String(record.amount), date: dateText });
    setFuelAction({ type: 'edit', record });
    setModalError('');
    setError('');
  }

  function openFuelDelete(record) {
    setFuelAction({ type: 'delete', record });
    setModalError('');
    setError('');
  }

  function closeFuelAction() {
    setFuelAction(null);
    setFuelSubmitting(false);
    setModalError('');
  }

  async function submitFuelEdit() {
    setFuelSubmitting(true);
    setModalError('');
    try {
      await api.updateFuelRecord(fuelAction.record.id, {
        amount: Number(fuelForm.amount),
        date: fuelForm.date,
      });
      setMessage('Carga actualizada correctamente.');
      closeFuelAction();
      await loadRecords();
      onFuelChanged?.();
    } catch (saveError) {
      setModalError(saveError.message);
      setFuelSubmitting(false);
    }
  }

  async function confirmFuelDelete() {
    setFuelSubmitting(true);
    setModalError('');
    try {
      await api.deleteFuelRecord(fuelAction.record.id);
      setMessage('Carga eliminada correctamente.');
      closeFuelAction();
      await loadRecords();
      onFuelChanged?.();
    } catch (deleteError) {
      setModalError(deleteError.message);
      setFuelSubmitting(false);
    }
  }

  function validateFleetEntries() {
    if (fleetEntries.length === 0) return 'Agregá al menos un vehículo a la carga por flota.';
    const ids = fleetEntries.map((entry) => entry.vehicleId);
    if (ids.some((id) => id === '')) return 'Seleccioná el vehículo en todas las filas.';
    if (new Set(ids).size !== ids.length) return 'Un vehículo no puede repetirse en la misma carga.';

    for (let index = 0; index < fleetEntries.length; index += 1) {
      const entry = fleetEntries[index];
      const current = Number(entry.pumpCurrent);
      if (entry.pumpCurrent === '' || !Number.isFinite(current) || current <= 0) {
        return `Vehículo ${index + 1}: la lectura actual de la bomba debe ser mayor que cero.`;
      }
      if (index === 0 && entry.pumpPrevious === '') continue;
      const previous = Number(entry.pumpPrevious);
      if (entry.pumpPrevious === '' || !Number.isFinite(previous) || previous < 0) {
        return `Vehículo ${index + 1}: la lectura anterior de la bomba es obligatoria.`;
      }
      if (current <= previous) {
        return `Vehículo ${index + 1}: la lectura actual debe ser mayor que la anterior.`;
      }
      if (previous !== Number(fleetEntries[index - 1].pumpCurrent)) {
        return `Vehículo ${index + 1}: la lectura anterior debe coincidir con la lectura actual del vehículo ${index}.`;
      }
    }
    return '';
  }

  async function submitIndividual() {
    setModalError('');
    setMessage('');
    if (!form.vehicleId || !form.amount) {
      setModalError('Seleccioná el vehículo y la lectura actual de la bomba.');
      return;
    }
    setSubmitting(true);
    try {
      await api.createFuelRecord({
        vehicleId: Number(form.vehicleId),
        amount: Number(form.amount),
      });
      setForm(emptyForm);
      setMessage('Carga registrada correctamente.');
      closeRegisterModal();
      await loadRecords();
      onFuelChanged?.();
    } catch (saveError) {
      setModalError(saveError.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function submitFleet() {
    setModalError('');
    setMessage('');
    const fleetError = validateFleetEntries();
    if (fleetError) {
      setModalError(fleetError);
      return;
    }
    setSubmitting(true);
    try {
      await api.createFuelRecord({
        origin: 'flota',
        entries: fleetEntries.map((entry) => ({
          vehicleId: Number(entry.vehicleId),
          pumpPrevious: optionalNumber(entry.pumpPrevious),
          pumpCurrent: optionalNumber(entry.pumpCurrent),
        })),
      });
      setFleetEntries([]);
      setMessage('Carga de flota registrada correctamente.');
      closeRegisterModal();
      await loadRecords();
      onFuelChanged?.();
    } catch (saveError) {
      setModalError(saveError.message);
    } finally {
      setSubmitting(false);
    }
  }

  const vehicleOptions = activeVehicles.map((vehicle) => ({ label: vehicle.name, value: vehicle.id }));

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={typography.eyebrow}>CCM FleetManager</Text>
          <Text style={typography.headlineLg}>Gasolinera</Text>
        </View>
        <AccountMenu email={user?.email} directPress onOpenAccount={onOpenAccount} />
      </View>

      <View style={styles.bentoRow}>
        <View style={styles.kpiCard}>
          <Text style={[typography.eyebrow, styles.kpiEyebrow]}>Gasto reciente</Text>
          <Text style={styles.kpiMoney} numberOfLines={1}>{formatMoney(summary.totalSpent)}</Text>
          <Text style={typography.bodySm}>
            {records.length === 0 ? 'Sin cargas' : records.length === 1 ? '1 carga' : `Últimas ${records.length} cargas`}
          </Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={[typography.eyebrow, styles.kpiEyebrowGreen]}>Rendimiento</Text>
          <View style={styles.kpiValRow}>
            <Text style={styles.kpiValue}>
              {summary.avgPerformance != null ? summary.avgPerformance.toFixed(1) : '—'}
            </Text>
            {summary.avgPerformance != null && <Text style={styles.kpiUnitGreen}>km/L</Text>}
          </View>
          <Text style={typography.bodySm}>Promedio calculado</Text>
        </View>
      </View>

      {error !== '' && <Text style={[styles.alert, styles.alertError]}>{error}</Text>}
      {message !== '' && <Text style={[styles.alert, styles.alertSuccess]}>{message}</Text>}

      {pendingVehicles.length > 0 && (
        <View style={styles.warningCard}>
          <Text style={styles.warningText}>
            {pendingVehicles.length === 1
              ? '1 vehículo aún no tiene actualizado el kilometraje de esta semana.'
              : `${pendingVehicles.length} vehículos aún no tienen actualizado el kilometraje de esta semana.`}
          </Text>
          <View style={styles.pendingList}>
            {pendingVehicles.map((vehicle) => (
              <Button
                key={vehicle.id}
                variant="secondary"
                size="sm"
                onPress={() => onRequestMileageUpdate?.(vehicle)}
                style={styles.pendingButton}
              >
                Actualizar {vehicle.name}
              </Button>
            ))}
          </View>
        </View>
      )}

      <View style={styles.section}>
        <View style={styles.sectionBar}>
          <View style={styles.titleWithBadge}>
            <Text style={typography.headlineMd}>Historial</Text>
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{records.length}</Text>
            </View>
          </View>
          <Button variant="primary" size="sm" onPress={openRegisterModal}>+ Registrar</Button>
        </View>

        {records.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>Aún no hay cargas registradas.</Text>
          </View>
        ) : (
          <View style={styles.cardList}>
            {records.map((record) => (
              <View key={record.id} style={styles.fuelCard}>
                <View style={styles.cardHeader}>
                  <View style={styles.cardHeaderLeft}>
                    <View style={styles.iconWell}>
                      <FuelGlyph tint={colors.secondary} />
                    </View>
                    <View style={styles.cardTitleWrap}>
                      <Text style={styles.cardTitle} numberOfLines={1}>
                        {record.vehicleAlias || `Vehículo #${record.vehicleId}`}
                        {record.odometer != null ? ` · ${formatMileage(record.odometer)} km` : ''}
                      </Text>
                      <Text style={typography.monoSm}>
                        {formatDate(record.date)} · {originLabel(record.origin)}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.cardAmount}>{formatMoney(record.amount)}</Text>
                </View>

                <View style={styles.metricsRow}>
                  <View style={styles.metricCol}>
                    <Text style={styles.metricLabel}>Litros</Text>
                    <Text style={styles.metricValue}>
                      {record.liters != null ? `${Number(record.liters).toFixed(2)} L` : '—'}
                    </Text>
                  </View>
                  <View style={styles.metricCol}>
                    <Text style={styles.metricLabel}>Rendimiento</Text>
                    <Text style={[styles.metricValue, record.kilometersPerLiter != null && styles.textGreen]}>
                      {record.kilometersPerLiter != null ? `${Number(record.kilometersPerLiter).toFixed(1)} km/L` : '—'}
                    </Text>
                  </View>
                  <View style={styles.metricCol}>
                    <Text style={styles.metricLabel}>Costo / km</Text>
                    <Text style={styles.metricValue}>
                      {record.costPerKilometer != null ? formatMoney(record.costPerKilometer) : '—'}
                    </Text>
                  </View>
                </View>

                <View style={styles.cardFooter}>
                  <TouchableOpacity style={styles.rowBtnSecondary} onPress={() => openFuelEdit(record)}>
                    <Text style={styles.rowBtnSecondaryText}>Editar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.rowBtnDanger} onPress={() => openFuelDelete(record)}>
                    <Text style={styles.rowBtnDangerText}>Borrar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>

      <AppModal
        visible={isRegisterOpen}
        onClose={closeRegisterModal}
        eyebrow="Gasolinera"
        title={mode === 'individual' ? 'Registrar carga individual' : 'Registrar carga por flota'}
      >
        <View style={styles.modeTabs}>
          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.modeTab, mode === 'individual' && styles.modeTabActive]}
            onPress={() => switchMode('individual')}
          >
            <Text style={[styles.modeTabText, mode === 'individual' && styles.modeTabTextActive]}>
              Individual
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.modeTab, mode === 'fleet' && styles.modeTabActive]}
            onPress={() => switchMode('fleet')}
          >
            <Text style={[styles.modeTabText, mode === 'fleet' && styles.modeTabTextActive]}>
              Por flota
            </Text>
          </TouchableOpacity>
        </View>

        {modalError !== '' && <Text style={[styles.alert, styles.alertError, styles.mb12]}>{modalError}</Text>}

        {mode === 'individual' ? (
          <View>
            <Select
              label="Vehículo"
              value={form.vehicleId}
              onChange={(value) => setForm((current) => ({ ...current, vehicleId: value }))}
              options={vehicleOptions}
              placeholder="Seleccionar vehículo"
              style={styles.fieldGap}
            />
            <Field
              label="Lectura actual (C$)"
              value={form.amount}
              onChangeText={(value) => setForm((current) => ({ ...current, amount: value }))}
              placeholder="Ej. 1900.00"
              keyboardType="numeric"
              hint="Lo que muestra la pantalla de la gasolinera."
              required
            />
            <View style={styles.modalActions}>
              <Button variant="secondary" onPress={closeRegisterModal} style={styles.flexBtn}>Cancelar</Button>
              <Button variant="primary" onPress={submitIndividual} loading={submitting} style={styles.flexBtn}>
                Guardar
              </Button>
            </View>
          </View>
        ) : (
          <View>
            <ScrollView style={styles.fleetScroll} nestedScrollEnabled keyboardShouldPersistTaps="handled">
              {fleetEntries.length === 0 && (
                <Text style={styles.fleetHint}>
                  Agrega los vehículos en el orden en que cargaron para encadenar las lecturas de bomba.
                </Text>
              )}
              {fleetEntries.map((entry, index) => (
                <View key={`${index}-${entry.vehicleId}`} style={styles.fleetEntry}>
                  <View style={styles.fleetEntryHeader}>
                    <Text style={styles.fleetTitle}>Vehículo {index + 1}</Text>
                    <TouchableOpacity style={styles.rowBtnDanger} onPress={() => removeFleetEntry(index)}>
                      <Text style={styles.rowBtnDangerText}>Quitar</Text>
                    </TouchableOpacity>
                  </View>
                  <Select
                    value={entry.vehicleId}
                    onChange={(value) => updateFleetEntry(index, 'vehicleId', value)}
                    options={vehicleOptions}
                    placeholder="Seleccionar vehículo"
                    style={styles.fieldGap}
                  />
                  <Field
                    label={index === 0 ? 'Lectura anterior (opcional)' : 'Lectura anterior'}
                    value={entry.pumpPrevious}
                    onChangeText={(value) => updateFleetEntry(index, 'pumpPrevious', value)}
                    keyboardType="numeric"
                  />
                  <Field
                    label="Lectura actual"
                    value={entry.pumpCurrent}
                    onChangeText={(value) => updateFleetEntry(index, 'pumpCurrent', value)}
                    keyboardType="numeric"
                    required
                  />
                </View>
              ))}
            </ScrollView>
            <Button variant="secondary" size="sm" onPress={addFleetEntry} fullWidth style={styles.addBtn}>
              + Agregar vehículo
            </Button>
            <View style={styles.modalActions}>
              <Button variant="secondary" onPress={closeRegisterModal} style={styles.flexBtn}>Cancelar</Button>
              <Button
                variant="primary"
                onPress={submitFleet}
                loading={submitting}
                disabled={fleetEntries.length === 0}
                style={styles.flexBtn}
              >
                Guardar flota
              </Button>
            </View>
          </View>
        )}
      </AppModal>

      <AppModal
        visible={fuelAction?.type === 'edit'}
        onClose={closeFuelAction}
        eyebrow="Gasolinera"
        title="Editar carga"
      >
        <Text style={styles.modalText}>
          {fuelAction?.record?.vehicleAlias} · {formatDate(fuelAction?.record?.date)}
        </Text>
        {modalError !== '' && <Text style={[styles.alert, styles.alertError, styles.mb12]}>{modalError}</Text>}
        <Field
          label="Monto (C$)"
          value={fuelForm.amount}
          onChangeText={(value) => setFuelForm((current) => ({ ...current, amount: value }))}
          keyboardType="numeric"
          required
        />
        <Field
          label="Fecha (AAAA-MM-DD)"
          value={fuelForm.date}
          onChangeText={(value) => setFuelForm((current) => ({ ...current, date: value }))}
          placeholder="2026-10-19"
          required
        />
        <View style={styles.modalActions}>
          <Button variant="secondary" onPress={closeFuelAction} style={styles.flexBtn}>Cancelar</Button>
          <Button variant="primary" onPress={submitFuelEdit} loading={fuelSubmitting} style={styles.flexBtn}>
            Guardar
          </Button>
        </View>
      </AppModal>

      <AppModal
        visible={fuelAction?.type === 'delete'}
        onClose={closeFuelAction}
        eyebrow="Gasolinera"
        title="Borrar carga"
      >
        {modalError !== '' && <Text style={[styles.alert, styles.alertError, styles.mb12]}>{modalError}</Text>}
        <Text style={styles.modalText}>
          ¿Borrar la carga de <Text style={styles.bold}>{fuelAction?.record?.vehicleAlias}</Text> por{' '}
          {formatMoney(fuelAction?.record?.amount)}? Se recalcularán los km y el rendimiento de las cargas posteriores.
        </Text>
        <View style={styles.modalActions}>
          <Button variant="secondary" onPress={closeFuelAction} style={styles.flexBtn}>Cancelar</Button>
          <Button variant="danger" onPress={confirmFuelDelete} loading={fuelSubmitting} style={styles.flexBtn}>
            Borrar carga
          </Button>
        </View>
      </AppModal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerText: {
    gap: 2,
    flexShrink: 1,
  },
  bentoRow: {
    flexDirection: 'row',
    gap: 12,
  },
  kpiCard: {
    flex: 1,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainer,
    padding: 12,
    gap: 8,
    justifyContent: 'space-between',
  },
  kpiEyebrow: {
    color: colors.primary,
  },
  kpiEyebrowGreen: {
    color: colors.secondary,
  },
  kpiMoney: {
    fontFamily: monoFont,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    color: colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  kpiValRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  kpiValue: {
    fontFamily: monoFont,
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '600',
    color: colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  kpiUnitGreen: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.secondary,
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
    marginBottom: 12,
  },
  warningCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.tertiaryBorder,
    backgroundColor: colors.tertiaryBg,
    padding: 14,
    gap: 10,
  },
  warningText: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.tertiary,
  },
  pendingList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pendingButton: {
    flexGrow: 1,
    flexBasis: 130,
  },
  section: {
    gap: 12,
  },
  sectionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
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
  emptyCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLow,
    padding: 16,
  },
  emptyText: {
    fontSize: 14,
    color: colors.onSurfaceVariant,
  },
  cardList: {
    gap: 12,
  },
  fuelCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLow,
    padding: 16,
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  iconWell: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitleWrap: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.onSurface,
  },
  cardAmount: {
    fontFamily: monoFont,
    fontSize: 14,
    fontWeight: '600',
    color: colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  metricsRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    paddingTop: 10,
    gap: 8,
  },
  metricCol: {
    flex: 1,
    gap: 2,
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.onSurfaceVariant,
  },
  metricValue: {
    fontFamily: monoFont,
    fontSize: 12,
    fontWeight: '500',
    color: colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  textGreen: {
    color: colors.secondary,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    paddingTop: 10,
  },
  rowBtnSecondary: {
    borderRadius: radii.xs,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceHigh,
    paddingHorizontal: 12,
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
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  rowBtnDangerText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.onErrorContainer,
  },
  modeTabs: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    backgroundColor: colors.surfaceLow,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radii.sm,
    padding: 4,
    gap: 4,
    marginBottom: 14,
  },
  modeTab: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radii.xs,
  },
  modeTabActive: {
    backgroundColor: colors.primary,
  },
  modeTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.onSurfaceVariant,
  },
  modeTabTextActive: {
    color: colors.onPrimary,
  },
  fieldGap: {
    marginBottom: 14,
  },
  fleetScroll: {
    maxHeight: 280,
    marginBottom: 10,
  },
  fleetHint: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.onSurfaceVariant,
    marginBottom: 10,
  },
  fleetEntry: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLow,
    padding: 12,
    marginBottom: 10,
  },
  fleetEntryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  fleetTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  addBtn: {
    marginBottom: 10,
  },
  fuelGlyphWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 17,
  },
  fuelGlyphBody: {
    width: 13,
    height: 17,
    borderRadius: 3,
    borderWidth: 1.7,
    padding: 2,
  },
  fuelGlyphTop: {
    height: 5,
    borderRadius: 1,
    opacity: 0.85,
  },
  fuelGlyphHose: {
    width: 5,
    height: 11,
    borderTopWidth: 1.6,
    borderRightWidth: 1.6,
    borderBottomWidth: 1.6,
    borderTopRightRadius: 3,
    borderBottomRightRadius: 3,
    marginLeft: -1,
  },
  modalText: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.onSurfaceVariant,
    marginBottom: 14,
  },
  bold: {
    fontWeight: '600',
    color: colors.onSurface,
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

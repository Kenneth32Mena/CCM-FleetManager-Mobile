import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { api } from '../lib/api';
import { colors, formatMileage, formatMoney, monoFont, radii, typography } from '../theme';
import { formatShortDate, sortVehicles } from '../utils/format';
import AccountMenu from '../components/AccountMenu';
import AppModal from '../components/Modal';
import Button from '../components/Button';
import Field from '../components/Field';
import Pill from '../components/Pill';
import Select from '../components/Select';
import HealthBadge from '../components/HealthBadge';
import VehiclePhase2Tabs from '../components/VehiclePhase2Tabs';

const DETAIL_TABS = [
  { key: 'combustible', label: 'Combustible' },
  { key: 'mantenimiento', label: 'Mantenimiento' },
  { key: 'documentos', label: 'Documentos' },
  { key: 'kilometraje', label: 'Kilometraje' },
];

const emptyVehicle = {
  brand: '',
  model: '',
  alias: '',
  year: '',
  motor: '',
  plate: '',
  color: '',
  initialMileage: '0',
};

function BusIcon({ tint = colors.primary }) {
  return (
    <View style={[styles.busGlyph, { borderColor: tint }]}>
      <View style={[styles.busGlyphWin, { backgroundColor: tint }]} />
      <View style={styles.busGlyphDots}>
        <View style={[styles.busGlyphDot, { backgroundColor: tint }]} />
        <View style={[styles.busGlyphDot, { backgroundColor: tint }]} />
      </View>
    </View>
  );
}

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

export default function VehiculosScreen({
  user,
  vehicles,
  setVehicles,
  conductors,
  routes,
  selectedId,
  setSelectedId,
  selectedVehicle,
  detailOpen,
  setDetailOpen,
  detailTab = 'combustible',
  setDetailTab,
  history,
  setHistory,
  mileageHistory = [],
  alertsSummary,
  refreshVersion = 0,
  onDataChanged,
  onGoToAlerts,
  isLoading,
  error,
  setError,
  totalMileage,
  onRequestWeekMileage,
  onOpenAccount,
}) {
  const [filter, setFilter] = useState('all');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [form, setForm] = useState(emptyVehicle);
  const [editingId, setEditingId] = useState(null);
  const [actionModal, setActionModal] = useState(null);
  const [mileageValue, setMileageValue] = useState('');

  function conductorName(vehicle) {
    return conductors.find((conductor) => String(conductor.id) === String(vehicle.driverId))?.name
      || 'Sin conductor';
  }

  function routeName(vehicle) {
    return routes.find((route) => String(route.id) === String(vehicle.routeId))?.name
      || 'Unidad de reserva';
  }

  const routedVehicles = useMemo(
    () => vehicles.filter((v) => v.active !== false && Boolean(v.routeId)),
    [vehicles]
  );

  const reserveVehicles = useMemo(
    () => vehicles.filter((v) => !v.routeId || v.active === false),
    [vehicles]
  );

  const activeCount = useMemo(
    () => vehicles.filter((v) => v.active !== false).length,
    [vehicles]
  );

  const inactiveCount = vehicles.length - activeCount;

  const averageHealth = useMemo(() => {
    const active = vehicles.filter((v) => v.active !== false);
    if (!active.length) return 100;
    const sum = active.reduce((acc, v) => acc + Number(v.healthScore ?? 100), 0);
    return Math.round(sum / active.length);
  }, [vehicles]);

  const filteredVehicles = useMemo(() => {
    if (filter === 'routed') return routedVehicles;
    if (filter === 'unassigned') return reserveVehicles;
    return vehicles;
  }, [filter, vehicles, routedVehicles, reserveVehicles]);

  function updateForm(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function openCreateForm() {
    setEditingId(null);
    setForm(emptyVehicle);
    setError('');
    setIsFormOpen(true);
  }

  function openEditForm(vehicle) {
    setEditingId(vehicle.id);
    setForm({
      brand: vehicle.brand || '',
      model: vehicle.model || '',
      alias: vehicle.alias || vehicle.name || '',
      year: String(vehicle.year || ''),
      motor: vehicle.motor || '',
      plate: vehicle.plate || '',
      color: vehicle.color || '',
      initialMileage: String(vehicle.initialMileage ?? vehicle.currentMileage ?? 0),
      driverId: vehicle.driverId || '',
      routeId: vehicle.routeId || '',
    });
    setError('');
    setIsFormOpen(true);
  }

  async function saveVehicle() {
    setError('');
    if (!form.brand.trim() || !form.model.trim() || !form.alias.trim() || !form.year
      || !form.plate.trim() || !form.color.trim()) {
      setError('Completá los campos obligatorios: marca, modelo, alias, año, placa y color.');
      return;
    }
    const payload = {
      brand: form.brand.trim(),
      model: form.model.trim(),
      alias: form.alias.trim(),
      year: Number(form.year),
      motor: form.motor.trim() || null,
      plate: form.plate.trim().toUpperCase(),
      color: form.color.trim(),
      initialMileage: Number(form.initialMileage),
      driverId: form.driverId || null,
      routeId: form.routeId || null,
    };
    try {
      const vehicle = editingId
        ? await api.updateVehicle(editingId, payload)
        : await api.createVehicle(payload);
      setVehicles((current) => {
        const next = editingId
          ? current.map((item) => (String(item.id) === String(vehicle.id) ? vehicle : item))
          : [...current, vehicle];
        return sortVehicles(next);
      });
      setSelectedId(vehicle.id);
      setForm(emptyVehicle);
      setIsFormOpen(false);
      onDataChanged?.();
    } catch (saveError) {
      setError(`No se pudo guardar el vehículo: ${saveError.message}`);
    }
  }

  function openMileageForm() {
    setMileageValue(String(selectedVehicle.currentMileage));
    setError('');
    setActionModal({ type: 'mileage' });
  }

  async function setSelectedMileage() {
    setError('');
    try {
      await api.updateMileage(selectedVehicle.id, Number(mileageValue));
      const data = await api.listVehicles();
      setVehicles(sortVehicles(data));
      setHistory(await api.listVehicleFuelHistory(selectedVehicle.id));
      setActionModal(null);
      onDataChanged?.();
    } catch (mileageError) {
      setError(`No se pudo actualizar el odómetro: ${mileageError.message}`);
    }
  }

  function removeSelectedVehicle() {
    setActionModal({ type: 'delete' });
  }

  async function confirmRemoveSelectedVehicle() {
    try {
      await api.deleteVehicle(selectedVehicle.id);
      const data = await api.listVehicles();
      const sortedVehicles = sortVehicles(data);
      setVehicles(sortedVehicles);
      setSelectedId(sortedVehicles[0]?.id ?? null);
      setActionModal(null);
      setDetailOpen(false);
      onDataChanged?.();
    } catch (deleteError) {
      setError(`No se pudo eliminar el vehículo: ${deleteError.message}`);
    }
  }

  function toggleVehicle(vehicle) {
    const nextActive = vehicle.active === false;
    setActionModal({ type: 'toggle', vehicle, nextActive });
  }

  async function confirmToggleVehicle() {
    const { vehicle, nextActive } = actionModal;
    const action = nextActive ? 'activar' : 'desactivar';
    try {
      const updated = await api.setVehicleActive(vehicle.id, nextActive);
      setVehicles((current) => sortVehicles(current.map((entry) => (
        String(entry.id) === String(updated.id) ? updated : entry
      ))));
      setActionModal(null);
      onDataChanged?.();
    } catch (statusError) {
      setError(`No se pudo ${action} el vehículo: ${statusError.message}`);
    }
  }

  const conductorOptions = [
    { label: 'Sin conductor asignado', value: '' },
    ...conductors.map((conductor) => ({ label: conductor.name, value: conductor.id })),
  ];
  const routeOptions = [
    { label: 'Sin ruta asignada', value: '' },
    ...routes.map((route) => ({ label: `${route.name} (${route.kilometersPerDay} km/día)`, value: route.id })),
  ];

  function statusFor(vehicle) {
    if (vehicle.active === false) return { variant: 'inactive', label: 'Inactivo', tint: colors.onSurfaceVariant };
    if (!vehicle.routeId) return { variant: 'warning', label: 'Reserva', tint: colors.tertiary };
    return { variant: 'active', label: 'Activo', tint: colors.primary };
  }

  const vehicleFormModal = (
    <AppModal
      visible={isFormOpen}
      onClose={() => setIsFormOpen(false)}
      eyebrow={editingId ? 'Actualizar unidad' : 'Nueva unidad'}
      title={editingId ? 'Editar vehículo' : 'Registrar vehículo'}
    >
      <ScrollView style={styles.formScroll} nestedScrollEnabled keyboardShouldPersistTaps="handled">
        <Field label="Marca" value={form.brand} onChangeText={(v) => updateForm('brand', v)} placeholder="Kia" required />
        <Field label="Modelo" value={form.model} onChangeText={(v) => updateForm('model', v)} placeholder="Combi" required />
        <Field label="Alias" value={form.alias} onChangeText={(v) => updateForm('alias', v)} placeholder="Kia Combi 03" required />
        <Field label="Año" value={form.year} onChangeText={(v) => updateForm('year', v)} placeholder="2002" keyboardType="numeric" required />
        <Field label="Motor" value={form.motor} onChangeText={(v) => updateForm('motor', v)} placeholder="14B" />
        <Field label="Placa" value={form.plate} onChangeText={(v) => updateForm('plate', v)} placeholder="M 00000" autoCapitalize="characters" required />
        <Field label="Color" value={form.color} onChangeText={(v) => updateForm('color', v)} placeholder="Amarillo/Verde" required />
        <Field label="Kilometraje inicial" value={form.initialMileage} onChangeText={(v) => updateForm('initialMileage', v)} placeholder="0" keyboardType="numeric" required />
        <Select
          label="Conductor"
          value={form.driverId || ''}
          onChange={(value) => updateForm('driverId', value)}
          options={conductorOptions}
          placeholder="Sin conductor asignado"
          style={styles.fieldGap}
        />
        <Select
          label="Ruta fija"
          value={form.routeId || ''}
          onChange={(value) => updateForm('routeId', value)}
          options={routeOptions}
          placeholder="Sin ruta asignada"
          style={styles.fieldGap}
        />
      </ScrollView>
      <View style={styles.modalActions}>
        <Button variant="secondary" onPress={() => setIsFormOpen(false)} style={styles.flexBtn}>Cancelar</Button>
        <Button variant="primary" onPress={saveVehicle} style={styles.flexBtn}>
          {editingId ? 'Actualizar' : 'Guardar'}
        </Button>
      </View>
    </AppModal>
  );

  const actionModals = (
    <>
      <AppModal
        visible={actionModal?.type === 'mileage'}
        onClose={() => setActionModal(null)}
        eyebrow="Odómetro"
        title="Ajustar kilometraje"
      >
        <Text style={styles.modalText}>
          Actualiza el kilometraje actual de <Text style={styles.bold}>{selectedVehicle?.name}</Text>.
        </Text>
        <Field
          label="Kilometraje actual"
          value={mileageValue}
          onChangeText={setMileageValue}
          keyboardType="numeric"
          required
        />
        <View style={styles.modalActions}>
          <Button variant="secondary" onPress={() => setActionModal(null)} style={styles.flexBtn}>Cancelar</Button>
          <Button variant="primary" onPress={setSelectedMileage} style={styles.flexBtn}>Guardar</Button>
        </View>
      </AppModal>

      <AppModal
        visible={actionModal?.type === 'delete' || actionModal?.type === 'toggle'}
        onClose={() => setActionModal(null)}
        eyebrow="Confirmar acción"
        title={actionModal?.type === 'delete' ? 'Eliminar vehículo' : 'Cambiar estado'}
      >
        <Text style={styles.modalText}>
          {actionModal?.type === 'delete'
            ? `¿Eliminar ${selectedVehicle?.name}? Esta acción no se puede deshacer.`
            : `¿Deseas ${actionModal?.nextActive ? 'activar' : 'desactivar'} ${actionModal?.vehicle?.name}?`}
        </Text>
        <View style={styles.modalActions}>
          <Button variant="secondary" onPress={() => setActionModal(null)} style={styles.flexBtn}>Cancelar</Button>
          <Button
            variant={actionModal?.type === 'toggle' && actionModal?.nextActive ? 'primary' : 'danger'}
            onPress={actionModal?.type === 'delete' ? confirmRemoveSelectedVehicle : confirmToggleVehicle}
            style={styles.flexBtn}
          >
            Confirmar
          </Button>
        </View>
      </AppModal>
    </>
  );

  if (detailOpen && selectedVehicle) {
    const st = statusFor(selectedVehicle);
    const delta = Number(selectedVehicle.currentMileage || 0) - Number(selectedVehicle.previousMileage || 0);
    return (
      <View style={styles.container}>
        <View style={styles.detailHeader}>
          <View style={styles.detailHeaderLeft}>
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.backBtn}
              onPress={() => setDetailOpen(false)}
              accessibilityLabel="Volver a Mi flota"
            >
              <Text style={styles.backBtnText}>←</Text>
            </TouchableOpacity>
            <View style={styles.detailTitleBlock}>
              <View style={styles.nameRow}>
                <Text style={typography.headlineMd} numberOfLines={1}>{selectedVehicle.name}</Text>
                <Pill variant={st.variant}>{st.label}</Pill>
              </View>
              <Text style={typography.monoSm}>
                {selectedVehicle.plate} · {selectedVehicle.year}
              </Text>
            </View>
          </View>
          <Button variant="secondary" size="sm" onPress={() => openEditForm(selectedVehicle)}>
            Editar
          </Button>
        </View>

        {error !== '' && <Text style={styles.alertError}>{error}</Text>}

        <View style={styles.heroCard}>
          <View style={styles.heroTop}>
            <View style={styles.heroMain}>
              <Text style={typography.eyebrow}>Kilometraje actual</Text>
              <View style={styles.heroValueRow}>
                <Text style={typography.displayMobile}>{formatMileage(selectedVehicle.currentMileage)}</Text>
                <Text style={styles.heroUnit}>km</Text>
              </View>
            </View>
            <View style={styles.heroSide}>
              <Text style={styles.heroDelta}>+{formatMileage(delta)} km</Text>
              <Text style={styles.heroPrev}>Anterior: {formatMileage(selectedVehicle.previousMileage)} km</Text>
            </View>
          </View>

          <Button variant="primary" onPress={() => onRequestWeekMileage(selectedVehicle)} fullWidth>
            Actualizar kilometraje
          </Button>
          <Button variant="secondary" size="sm" onPress={openMileageForm} fullWidth>
            Ajustar kilometraje manualmente
          </Button>
        </View>

        <HealthBadge
          score={selectedVehicle.healthScore}
          status={selectedVehicle.healthStatus}
          label={selectedVehicle.healthLabel}
        />

        <View style={styles.specsGrid}>
          <View style={styles.specCard}>
            <Text style={styles.specLabel}>Conductor</Text>
            <Text style={styles.specValue} numberOfLines={2}>{conductorName(selectedVehicle)}</Text>
          </View>
          <View style={styles.specCard}>
            <Text style={styles.specLabel}>Ruta asignada</Text>
            <Text style={styles.specValue} numberOfLines={2}>
              {routes.find((r) => String(r.id) === String(selectedVehicle.routeId))?.name || 'Sin ruta'}
            </Text>
          </View>
          <View style={styles.specCard}>
            <Text style={styles.specLabel}>Motor</Text>
            <Text style={styles.specValueMono} numberOfLines={1}>{selectedVehicle.motor || 'Pendiente'}</Text>
          </View>
          <View style={styles.specCard}>
            <Text style={styles.specLabel}>Color</Text>
            <Text style={styles.specValue} numberOfLines={1}>{selectedVehicle.color}</Text>
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.subTabsRow}>
          {DETAIL_TABS.map((tab) => {
            const active = detailTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                activeOpacity={0.85}
                style={[styles.subTab, active && styles.subTabActive]}
                onPress={() => setDetailTab?.(tab.key)}
              >
                <Text style={[styles.subTabText, active && styles.subTabTextActive]}>{tab.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {detailTab === 'combustible' ? (
          <View style={styles.section}>
            <View style={styles.sectionBar}>
              <View style={styles.titleWithBadge}>
                <Text style={typography.headlineMd}>Historial de combustible</Text>
                <View style={styles.countBadge}>
                  <Text style={styles.countBadgeText}>{history.length}</Text>
                </View>
              </View>
            </View>

            {history.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>Sin cargas de combustible registradas.</Text>
              </View>
            ) : (
              <View style={styles.listGap}>
                {history.slice(0, 6).map((entry) => (
                  <View key={entry.id} style={styles.fuelCard}>
                    <View style={styles.fuelTop}>
                      <View style={styles.fuelTopLeft}>
                        <View style={styles.iconWell}>
                          <FuelGlyph tint={colors.secondary} />
                        </View>
                        <View>
                          <Text style={styles.fuelOdo}>
                            {entry.odometer != null ? `${formatMileage(Number(entry.odometer))} km` : '—'}
                          </Text>
                          <Text style={typography.monoSm}>{formatShortDate(entry.date)}</Text>
                        </View>
                      </View>
                      <Text style={styles.fuelAmount}>{formatMoney(entry.amount)}</Text>
                    </View>

                    <View style={styles.fuelMetrics}>
                      <View style={styles.metricCol}>
                        <Text style={styles.metricLabel}>Litros</Text>
                        <Text style={styles.metricVal}>{Number(entry.liters).toFixed(2)} L</Text>
                      </View>
                      <View style={styles.metricCol}>
                        <Text style={styles.metricLabel}>Rendimiento</Text>
                        <Text style={[styles.metricVal, entry.kilometersPerLiter != null && styles.textGreen]}>
                          {entry.kilometersPerLiter != null ? `${Number(entry.kilometersPerLiter).toFixed(1)} km/L` : '—'}
                        </Text>
                      </View>
                      <View style={styles.metricCol}>
                        <Text style={styles.metricLabel}>Costo / km</Text>
                        <Text style={styles.metricVal}>
                          {entry.costPerKilometer != null ? formatMoney(entry.costPerKilometer) : '—'}
                        </Text>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        ) : (
          <VehiclePhase2Tabs
            vehicle={selectedVehicle}
            activeTab={detailTab}
            mileageHistory={mileageHistory}
            refreshVersion={refreshVersion}
            onDataChanged={onDataChanged}
            onRequestWeekMileage={onRequestWeekMileage}
          />
        )}

        <View style={styles.dangerSection}>
          <Button
            variant={selectedVehicle.active === false ? 'primary' : 'danger'}
            onPress={() => toggleVehicle(selectedVehicle)}
            fullWidth
          >
            {selectedVehicle.active === false ? 'Activar unidad' : 'Desactivar unidad'}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onPress={removeSelectedVehicle}
            style={styles.deleteBtn}
            fullWidth
          >
            Eliminar unidad
          </Button>
        </View>

        {vehicleFormModal}
        {actionModals}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={typography.eyebrow}>CCM FleetManager</Text>
          <Text style={typography.headlineLg}>Mi flota</Text>
        </View>
        <AccountMenu email={user?.email} directPress onOpenAccount={onOpenAccount} />
      </View>

      {error !== '' && <Text style={styles.alertError}>{error}</Text>}
      {isLoading && <Text style={styles.loadingText}>Cargando vehículos...</Text>}

      <View style={styles.bentoRow}>
        <View style={styles.kpiCard}>
          <Text style={[typography.eyebrow, styles.kpiEyebrow]}>Kilometraje</Text>
          <View style={styles.kpiValRow}>
            <Text style={styles.kpiValue} numberOfLines={1}>{formatMileage(totalMileage)}</Text>
            <Text style={styles.kpiUnitPrimary}>km</Text>
          </View>
          <Text style={typography.bodySm}>Odómetro virtual</Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={[typography.eyebrow, styles.kpiEyebrowGreen]}>Unidades</Text>
          <View style={styles.kpiValRow}>
            <Text style={styles.kpiValue}>{vehicles.length}</Text>
            <Text style={styles.kpiSubGreen}>{routedVehicles.length} con ruta</Text>
          </View>
          <Text style={typography.bodySm}>
            {inactiveCount === 0 ? 'Todas operativas' : `${activeCount} operativas`}
          </Text>
        </View>
      </View>

      <View style={styles.bentoRow}>
        <View style={styles.kpiCard}>
          <Text style={[typography.eyebrow, styles.kpiEyebrowGreen]}>Salud promedio</Text>
          <View style={styles.kpiValRow}>
            <Text style={styles.kpiValue}>{averageHealth}</Text>
            <Text style={typography.monoSm}>/ 100</Text>
          </View>
          <Text style={typography.bodySm}>Mantenimiento + docs</Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          style={[styles.kpiCard, styles.kpiCardAction]}
          onPress={onGoToAlerts}
        >
          <Text
            style={[
              typography.eyebrow,
              Number(alertsSummary?.critical || 0) > 0 ? styles.kpiEyebrowError : styles.kpiEyebrowWarn,
            ]}
          >
            Alertas activas
          </Text>
          <View style={styles.kpiValRow}>
            <Text style={styles.kpiValue}>{Number(alertsSummary?.total || 0)}</Text>
            <Text style={typography.bodySm}>
              {Number(alertsSummary?.critical || 0)} crít.
            </Text>
          </View>
          <Text style={styles.kpiLink}>Ver alertas ›</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionBar}>
          <View style={styles.titleWithBadge}>
            <Text style={typography.headlineMd}>Vehículos</Text>
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{vehicles.length}</Text>
            </View>
          </View>
          <Button variant="primary" size="sm" onPress={openCreateForm}>+ Registrar</Button>
        </View>

        <View style={styles.filterTabs}>
          {[
            { key: 'all', label: `Todas (${vehicles.length})` },
            { key: 'routed', label: `Con ruta (${routedVehicles.length})` },
            { key: 'unassigned', label: `Reserva (${reserveVehicles.length})` },
          ].map((tab) => {
            const active = filter === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                activeOpacity={0.85}
                style={[styles.filterTab, active && styles.filterTabActive]}
                onPress={() => setFilter(tab.key)}
              >
                <Text style={[styles.filterTabText, active && styles.filterTabTextActive]} numberOfLines={1}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {filteredVehicles.length === 0 && !isLoading ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No hay unidades en este filtro.</Text>
          </View>
        ) : (
          <View style={styles.rowList}>
            {filteredVehicles.map((vehicle) => {
              const st = statusFor(vehicle);
              const selected = String(vehicle.id) === String(selectedId);
              return (
                <TouchableOpacity
                  key={vehicle.id}
                  activeOpacity={0.8}
                  style={[styles.vehicleRow, selected && styles.vehicleRowSelected]}
                  onPress={() => {
                    setSelectedId(vehicle.id);
                    setDetailOpen(true);
                  }}
                >
                  <View style={styles.rowLeft}>
                    <View style={styles.iconWellLg}>
                      <BusIcon tint={st.tint} />
                    </View>
                    <View style={styles.rowText}>
                      <View style={styles.rowTitleLine}>
                        <Text style={styles.rowName} numberOfLines={1}>{vehicle.name}</Text>
                        <Text style={styles.rowPlate} numberOfLines={1}>
                          {vehicle.plate} · {vehicle.year}
                        </Text>
                      </View>
                      <Text style={styles.rowMeta} numberOfLines={1}>
                        {conductorName(vehicle)} · {routeName(vehicle)}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.rowRight}>
                    <HealthBadge
                      score={vehicle.healthScore}
                      status={vehicle.healthStatus}
                      label={vehicle.healthLabel}
                      compact
                    />
                    <Pill variant={st.variant}>{st.label}</Pill>
                    <Text style={styles.chevron}>›</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      {vehicleFormModal}
      {actionModals}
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
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  detailHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    minWidth: 0,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnText: {
    fontSize: 20,
    color: colors.onSurface,
    lineHeight: 22,
  },
  detailTitleBlock: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  alertError: {
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.errorBorder,
    backgroundColor: colors.errorContainer,
    padding: 12,
    fontSize: 13,
    fontWeight: '600',
    color: colors.onErrorContainer,
  },
  loadingText: {
    fontSize: 14,
    color: colors.onSurfaceVariant,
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
  kpiValRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    flexWrap: 'wrap',
  },
  kpiValue: {
    fontFamily: monoFont,
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '600',
    color: colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  kpiUnitPrimary: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  kpiSubGreen: {
    fontSize: 12,
    color: colors.secondary,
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
  filterTabs: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    backgroundColor: colors.surfaceContainer,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radii.sm,
    padding: 4,
    gap: 4,
  },
  filterTab: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.xs,
  },
  filterTabActive: {
    backgroundColor: colors.primary,
  },
  filterTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.onSurfaceVariant,
  },
  filterTabTextActive: {
    color: colors.onPrimary,
  },
  rowList: {
    gap: 8,
  },
  vehicleRow: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLow,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  vehicleRowSelected: {
    borderColor: colors.primaryBorderActive,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  iconWellLg: {
    width: 40,
    height: 40,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWell: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowTitleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  rowName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.onSurface,
  },
  rowPlate: {
    fontFamily: monoFont,
    fontSize: 12,
    color: colors.onSurfaceVariant,
    fontVariant: ['tabular-nums'],
  },
  rowMeta: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  chevron: {
    fontSize: 20,
    color: colors.onSurfaceVariant,
    lineHeight: 22,
  },
  heroCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainer,
    padding: 16,
    gap: 12,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  heroMain: {
    gap: 4,
  },
  heroValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  heroUnit: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.primary,
  },
  heroSide: {
    alignItems: 'flex-end',
    gap: 4,
  },
  heroDelta: {
    fontFamily: monoFont,
    fontSize: 12,
    fontWeight: '500',
    color: colors.secondary,
    fontVariant: ['tabular-nums'],
  },
  heroPrev: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
    fontVariant: ['tabular-nums'],
  },
  specsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  specCard: {
    width: '48.5%',
    flexGrow: 1,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLow,
    padding: 12,
    gap: 4,
  },
  specLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.onSurfaceVariant,
  },
  specValue: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.onSurface,
  },
  specValueMono: {
    fontFamily: monoFont,
    fontSize: 15,
    fontWeight: '500',
    color: colors.onSurface,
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
  listGap: {
    gap: 10,
  },
  fuelCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLow,
    padding: 14,
    gap: 10,
  },
  fuelTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  fuelTopLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexShrink: 1,
  },
  fuelOdo: {
    fontFamily: monoFont,
    fontSize: 15,
    fontWeight: '600',
    color: colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  fuelAmount: {
    fontFamily: monoFont,
    fontSize: 14,
    fontWeight: '600',
    color: colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  fuelMetrics: {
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
  metricVal: {
    fontFamily: monoFont,
    fontSize: 12,
    fontWeight: '500',
    color: colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  textGreen: {
    color: colors.secondary,
  },
  dangerSection: {
    paddingTop: 8,
    gap: 8,
  },
  deleteBtn: {
    marginTop: 2,
  },
  busGlyph: {
    width: 19,
    height: 17,
    borderRadius: 4,
    borderWidth: 1.7,
    padding: 2,
    justifyContent: 'space-between',
  },
  busGlyphWin: {
    height: 6,
    borderRadius: 1,
    opacity: 0.75,
  },
  busGlyphDots: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 1,
  },
  busGlyphDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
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
  formScroll: {
    maxHeight: 400,
    marginBottom: 8,
  },
  fieldGap: {
    marginBottom: 14,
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
  kpiCardAction: {
    borderColor: colors.primaryBorderSoft,
  },
  kpiEyebrowWarn: {
    color: colors.tertiary,
  },
  kpiEyebrowError: {
    color: colors.error,
  },
  kpiLink: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  subTabsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 2,
  },
  subTab: {
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLow,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  subTabActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryBg,
  },
  subTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.onSurfaceVariant,
  },
  subTabTextActive: {
    color: colors.primary,
  },
});

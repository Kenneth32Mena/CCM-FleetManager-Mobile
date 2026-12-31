import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { api } from '../lib/api';
import { reportActivity } from '../lib/useIdleTimeout';
import { colors, formatMileage, monoFont, radii } from '../theme';
import { WEEK_DAYS, sortVehicles } from '../utils/format';
import AppModal from '../components/Modal';
import Button from '../components/Button';
import VehiculosScreen from './VehiculosScreen';
import CargaCombustibleScreen from './CargaCombustibleScreen';
import AlertasScreen from './AlertasScreen';
import ReportesScreen from './ReportesScreen';
import CuentaScreen from './CuentaScreen';

function NavIcon({ type, active }) {
  const tint = active ? colors.primary : colors.onSurfaceVariant;
  if (type === 'fleet') {
    return (
      <View style={[styles.iconBus, { borderColor: tint }]}>
        <View style={[styles.iconBusWin, { backgroundColor: tint, opacity: active ? 1 : 0.7 }]} />
        <View style={styles.iconBusWheels}>
          <View style={[styles.iconDot, { backgroundColor: tint }]} />
          <View style={[styles.iconDot, { backgroundColor: tint }]} />
        </View>
      </View>
    );
  }
  if (type === 'fuel') {
    return (
      <View style={styles.iconFuelWrap}>
        <View style={[styles.iconFuelBody, { borderColor: tint }]}>
          <View style={[styles.iconFuelTop, { backgroundColor: tint, opacity: active ? 1 : 0.65 }]} />
        </View>
        <View style={[styles.iconFuelHose, { borderColor: tint }]} />
      </View>
    );
  }
  if (type === 'alerts') {
    return (
      <View style={styles.iconBellWrap}>
        <View style={[styles.iconBellDome, { borderColor: tint, backgroundColor: active ? tint : 'transparent' }]} />
        <View style={[styles.iconBellBase, { backgroundColor: tint }]} />
        <View style={[styles.iconBellClapper, { backgroundColor: tint }]} />
      </View>
    );
  }
  if (type === 'reports') {
    return (
      <View style={styles.iconChartWrap}>
        <View style={[styles.iconBar, styles.iconBarSm, { backgroundColor: tint }]} />
        <View style={[styles.iconBar, styles.iconBarLg, { backgroundColor: tint }]} />
        <View style={[styles.iconBar, styles.iconBarMd, { backgroundColor: tint }]} />
      </View>
    );
  }
  return (
    <View style={styles.iconUserWrap}>
      <View style={[styles.iconUserHead, { borderColor: tint, backgroundColor: active ? tint : 'transparent' }]} />
      <View style={[styles.iconUserBody, { borderColor: tint, backgroundColor: active ? tint : 'transparent' }]} />
    </View>
  );
}

const EMPTY_ALERTS = {
  summary: {
    total: 0,
    critical: 0,
    warning: 0,
    pending: 0,
    byCategory: { mantenimiento: 0, documento: 0, kilometraje: 0 },
  },
  alerts: [],
  vehicleHealth: {},
};

export default function HomeScreen({ user, onSignOut }) {
  const [vehicles, setVehicles] = useState([]);
  const [conductors, setConductors] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [vehicleDetailOpen, setVehicleDetailOpen] = useState(false);
  const [detailTab, setDetailTab] = useState('combustible');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [history, setHistory] = useState([]);
  const [mileageHistory, setMileageHistory] = useState([]);
  const [alertsData, setAlertsData] = useState(EMPTY_ALERTS);
  const [alertsLoading, setAlertsLoading] = useState(false);
  const [alertsError, setAlertsError] = useState('');
  const [dataVersion, setDataVersion] = useState(0);
  const [activeModule, setActiveModule] = useState('vehicles');
  const [weekTargetId, setWeekTargetId] = useState(null);
  const [workedDays, setWorkedDays] = useState([]);
  const [weekError, setWeekError] = useState('');
  const [weekSubmitting, setWeekSubmitting] = useState(false);

  const selectedVehicle = vehicles.find(({ id }) => String(id) === String(selectedId)) ?? vehicles[0];
  const weekTarget = vehicles.find(({ id }) => String(id) === String(weekTargetId)) ?? null;
  const weekRoute = weekTarget ? routes.find((route) => String(route.id) === String(weekTarget.routeId)) : null;
  const weekKilometersPerDay = weekRoute ? Number(weekRoute.kilometersPerDay) : null;
  const weekDailyValid = Number.isFinite(weekKilometersPerDay) && weekKilometersPerDay >= 0;
  const weekTotalKm = weekDailyValid ? weekKilometersPerDay * workedDays.length : 0;
  const weekBlockedReason = !weekTarget
    ? 'Selecciona un vehículo.'
    : weekTarget.active === false
      ? 'El vehículo está inactivo y no puede actualizarse.'
      : !weekRoute
        ? 'El vehículo no tiene una ruta fija asignada.'
        : !weekDailyValid
          ? 'La ruta no tiene kilómetros por día válidos.'
          : workedDays.length === 0
            ? 'Selecciona al menos un día trabajado.'
            : '';

  async function refreshAlerts() {
    setAlertsLoading(true);
    setAlertsError('');
    try {
      setAlertsData(await api.getAlerts());
    } catch (loadError) {
      setAlertsError(`No se pudieron cargar las alertas: ${loadError.message}`);
    } finally {
      setAlertsLoading(false);
    }
  }

  async function refreshVehiclesAndAlerts() {
    const [data] = await Promise.all([
      api.listVehicles(),
      refreshAlerts(),
    ]);
    const sorted = sortVehicles(data);
    setVehicles(sorted);
    return sorted;
  }

  async function refreshVehicleHistories(vehicleId) {
    if (!vehicleId) {
      setHistory([]);
      setMileageHistory([]);
      return;
    }
    const [fuel, mileage] = await Promise.all([
      api.listVehicleFuelHistory(vehicleId).catch(() => []),
      api.listMileageHistory(vehicleId).catch(() => []),
    ]);
    setHistory(fuel);
    setMileageHistory(mileage);
  }

  function handleDataChanged() {
    refreshVehiclesAndAlerts().catch(() => {});
    setDataVersion((current) => current + 1);
  }

  useEffect(() => {
    let alive = true;
    async function loadInitial() {
      try {
        const [data, conductorData, routeData] = await Promise.all([
          api.listVehicles(),
          api.listConductors(),
          api.listRoutes(),
        ]);
        if (!alive) return;
        const sortedVehicles = sortVehicles(data);
        setVehicles(sortedVehicles);
        setConductors(conductorData);
        setRoutes(routeData);
        setSelectedId((current) => current ?? sortedVehicles[0]?.id ?? null);
        await refreshAlerts();
      } catch (queryError) {
        if (alive) setError(`No se pudieron cargar los vehículos: ${queryError.message}`);
      }
      if (alive) setIsLoading(false);
    }
    loadInitial();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedVehicle) {
      setHistory([]);
      setMileageHistory([]);
      return;
    }
    refreshVehicleHistories(selectedVehicle.id);
  }, [selectedVehicle?.id, dataVersion]);

  function openWeekModal(vehicle) {
    if (!vehicle) return;
    setWeekError('');
    setWorkedDays([]);
    setWeekTargetId(vehicle.id);
  }

  function openWeekModalById(vehicleId) {
    const target = vehicles.find((item) => String(item.id) === String(vehicleId));
    if (target) openWeekModal(target);
  }

  function closeWeekModal() {
    setWeekTargetId(null);
    setWorkedDays([]);
    setWeekError('');
  }

  function toggleWorkedDay(day) {
    setWorkedDays((current) => (
      current.includes(day) ? current.filter((item) => item !== day) : [...current, day]
    ));
  }

  async function submitWeekMileage() {
    setWeekError('');
    if (weekBlockedReason) {
      setWeekError(weekBlockedReason);
      return;
    }
    setWeekSubmitting(true);
    try {
      await api.advanceMileageByWorkedDays(weekTarget.id, workedDays);
      await refreshVehiclesAndAlerts();
      if (String(selectedVehicle?.id) === String(weekTarget.id)) {
        await refreshVehicleHistories(weekTarget.id);
      }
      setDataVersion((current) => current + 1);
      closeWeekModal();
    } catch (advanceError) {
      setWeekError(`No se pudo actualizar el kilometraje: ${advanceError.message}`);
    } finally {
      setWeekSubmitting(false);
    }
  }

  function openVehicleFromAlert(vehicleId, targetTab) {
    setSelectedId(vehicleId);
    setDetailTab(targetTab || 'combustible');
    setVehicleDetailOpen(true);
    setActiveModule('vehicles');
  }

  const totalMileage = useMemo(
    () => vehicles.reduce((total, vehicle) => total + Number(vehicle.currentMileage || 0), 0),
    [vehicles]
  );

  function pressTab(tab) {
    if (tab === 'vehicles' && activeModule === 'vehicles') {
      setVehicleDetailOpen(false);
    }
    setActiveModule(tab);
  }

  const alertCount = Number(alertsData?.summary?.total || 0);
  const criticalCount = Number(alertsData?.summary?.critical || 0);

  return (
    <View
      style={styles.screen}
      onStartShouldSetResponderCapture={() => {
        reportActivity();
        return false;
      }}
    >
      <View style={styles.content}>
        {activeModule === 'vehicles' && (
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            <VehiculosScreen
              user={user}
              vehicles={vehicles}
              setVehicles={setVehicles}
              conductors={conductors}
              routes={routes}
              selectedId={selectedId}
              setSelectedId={setSelectedId}
              selectedVehicle={selectedVehicle}
              detailOpen={vehicleDetailOpen}
              setDetailOpen={setVehicleDetailOpen}
              detailTab={detailTab}
              setDetailTab={setDetailTab}
              history={history}
              setHistory={setHistory}
              mileageHistory={mileageHistory}
              alertsSummary={alertsData?.summary}
              refreshVersion={dataVersion}
              onDataChanged={handleDataChanged}
              onGoToAlerts={() => setActiveModule('alerts')}
              isLoading={isLoading}
              error={error}
              setError={setError}
              totalMileage={totalMileage}
              onRequestWeekMileage={openWeekModal}
              onOpenAccount={() => setActiveModule('account')}
            />
          </ScrollView>
        )}

        {activeModule === 'fuel' && (
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            <CargaCombustibleScreen
              user={user}
              vehicles={vehicles}
              routes={routes}
              onRequestMileageUpdate={openWeekModal}
              onFuelChanged={handleDataChanged}
              onOpenAccount={() => setActiveModule('account')}
            />
          </ScrollView>
        )}

        {activeModule === 'alerts' && (
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            <AlertasScreen
              user={user}
              alertsData={alertsData}
              loading={alertsLoading}
              error={alertsError}
              onRefresh={refreshVehiclesAndAlerts}
              onOpenVehicle={openVehicleFromAlert}
              onRequestMileageUpdate={openWeekModalById}
              onOpenAccount={() => setActiveModule('account')}
            />
          </ScrollView>
        )}

        {activeModule === 'reports' && (
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            <ReportesScreen
              user={user}
              vehicles={vehicles}
              routes={routes}
              refreshVersion={dataVersion}
              onOpenAccount={() => setActiveModule('account')}
            />
          </ScrollView>
        )}

        {activeModule === 'account' && (
          <CuentaScreen
            user={user}
            conductors={conductors}
            setConductors={setConductors}
            routes={routes}
            setRoutes={setRoutes}
            onSignOut={onSignOut}
          />
        )}
      </View>

      <View style={styles.bottomNav} accessibilityRole="tablist">
        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.navItem}
          onPress={() => pressTab('vehicles')}
          accessibilityRole="tab"
          accessibilityState={{ selected: activeModule === 'vehicles' }}
        >
          <NavIcon type="fleet" active={activeModule === 'vehicles'} />
          <Text style={[styles.navLabel, activeModule === 'vehicles' && styles.navLabelActive]} numberOfLines={1}>
            Flota
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.navItem}
          onPress={() => pressTab('fuel')}
          accessibilityRole="tab"
          accessibilityState={{ selected: activeModule === 'fuel' }}
        >
          <NavIcon type="fuel" active={activeModule === 'fuel'} />
          <Text style={[styles.navLabel, activeModule === 'fuel' && styles.navLabelActive]} numberOfLines={1}>
            Diesel
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.navItem}
          onPress={() => pressTab('alerts')}
          accessibilityRole="tab"
          accessibilityState={{ selected: activeModule === 'alerts' }}
        >
          <View style={styles.navIconBadgeWrap}>
            <NavIcon type="alerts" active={activeModule === 'alerts'} />
            {alertCount > 0 && (
              <View style={[styles.navBadge, criticalCount > 0 ? styles.navBadgeCrit : styles.navBadgeWarn]}>
                <Text style={[styles.navBadgeText, criticalCount > 0 ? styles.navBadgeTextCrit : styles.navBadgeTextWarn]}>
                  {alertCount > 99 ? '99+' : alertCount}
                </Text>
              </View>
            )}
          </View>
          <Text style={[styles.navLabel, activeModule === 'alerts' && styles.navLabelActive]} numberOfLines={1}>
            Alertas
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.navItem}
          onPress={() => pressTab('reports')}
          accessibilityRole="tab"
          accessibilityState={{ selected: activeModule === 'reports' }}
        >
          <NavIcon type="reports" active={activeModule === 'reports'} />
          <Text style={[styles.navLabel, activeModule === 'reports' && styles.navLabelActive]} numberOfLines={1}>
            Reportes
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.navItem}
          onPress={() => pressTab('account')}
          accessibilityRole="tab"
          accessibilityState={{ selected: activeModule === 'account' }}
        >
          <NavIcon type="account" active={activeModule === 'account'} />
          <Text style={[styles.navLabel, activeModule === 'account' && styles.navLabelActive]} numberOfLines={1}>
            Cuenta
          </Text>
        </TouchableOpacity>
      </View>

      <AppModal
        visible={Boolean(weekTarget)}
        onClose={closeWeekModal}
        eyebrow="Kilometraje semanal"
        title="Días trabajados"
      >
        <Text style={styles.modalText}>
          Selecciona los días de lunes a viernes que {weekTarget?.name} trabajó. Se sumarán{' '}
          <Text style={styles.modalHighlight}>{weekKilometersPerDay ?? 0} km</Text> por día según su ruta fija.
        </Text>

        <View style={styles.daysRow}>
          {WEEK_DAYS.map((day) => {
            const active = workedDays.includes(day.key);
            return (
              <TouchableOpacity
                key={day.key}
                activeOpacity={0.85}
                style={[styles.dayTab, active ? styles.dayTabActive : styles.dayTabIdle]}
                onPress={() => toggleWorkedDay(day.key)}
              >
                <Text style={[styles.dayTabText, active && styles.dayTabTextActive]}>{day.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Días seleccionados</Text>
            <Text style={styles.statValue}>{workedDays.length}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Kilometraje a sumar</Text>
            <Text style={[styles.statValue, styles.statValueGreen]}>+{formatMileage(weekTotalKm)} km</Text>
          </View>
        </View>

        {(weekError || weekBlockedReason) !== '' && (
          <View style={styles.warningCard}>
            <Text style={styles.warningText}>{weekError || weekBlockedReason}</Text>
          </View>
        )}

        <View style={styles.modalActions}>
          <Button variant="secondary" onPress={closeWeekModal} style={styles.modalAction}>Cancelar</Button>
          <Button
            variant="primary"
            onPress={submitWeekMileage}
            loading={weekSubmitting}
            disabled={Boolean(weekBlockedReason)}
            style={styles.modalAction}
          >
            Actualizar
          </Button>
        </View>
      </AppModal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 24,
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceLowest,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    paddingHorizontal: 6,
    paddingVertical: 8,
    gap: 2,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 6,
    borderRadius: radii.sm,
  },
  navIconBadgeWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBadge: {
    position: 'absolute',
    top: -6,
    right: -11,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBadgeCrit: {
    backgroundColor: colors.errorContainer,
  },
  navBadgeWarn: {
    backgroundColor: colors.tertiaryBg,
    borderWidth: 1,
    borderColor: colors.tertiaryBorder,
  },
  navBadgeText: {
    fontFamily: monoFont,
    fontSize: 9,
    fontWeight: '700',
    lineHeight: 11,
  },
  navBadgeTextCrit: {
    color: colors.onErrorContainer,
  },
  navBadgeTextWarn: {
    color: colors.tertiary,
  },
  navLabel: {
    fontSize: 11,
    fontWeight: '600',
    lineHeight: 13,
    letterSpacing: 0.2,
    color: colors.onSurfaceVariant,
  },
  navLabelActive: {
    color: colors.primary,
  },
  iconBus: {
    width: 19,
    height: 17,
    borderRadius: 4,
    borderWidth: 1.7,
    padding: 2,
    justifyContent: 'space-between',
  },
  iconBusWin: {
    height: 6,
    borderRadius: 1,
  },
  iconBusWheels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 1,
  },
  iconDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
  },
  iconFuelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 17,
  },
  iconFuelBody: {
    width: 13,
    height: 17,
    borderRadius: 3,
    borderWidth: 1.7,
    padding: 2,
  },
  iconFuelTop: {
    height: 5,
    borderRadius: 1,
  },
  iconFuelHose: {
    width: 5,
    height: 11,
    borderTopWidth: 1.6,
    borderRightWidth: 1.6,
    borderBottomWidth: 1.6,
    borderTopRightRadius: 3,
    borderBottomRightRadius: 3,
    marginLeft: -1,
  },
  iconBellWrap: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    width: 18,
    height: 17,
  },
  iconBellDome: {
    width: 12,
    height: 11,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    borderWidth: 1.7,
    borderBottomWidth: 0,
  },
  iconBellBase: {
    width: 16,
    height: 2,
    borderRadius: 1,
  },
  iconBellClapper: {
    width: 4,
    height: 2,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
    marginTop: 1,
  },
  iconChartWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 2.5,
    width: 18,
    height: 17,
    paddingBottom: 1,
  },
  iconBar: {
    width: 4,
    borderRadius: 1,
  },
  iconBarSm: {
    height: 7,
  },
  iconBarMd: {
    height: 11,
  },
  iconBarLg: {
    height: 15,
  },
  iconUserWrap: {
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 17,
    width: 18,
  },
  iconUserHead: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.7,
  },
  iconUserBody: {
    width: 15,
    height: 7,
    borderTopLeftRadius: 7,
    borderTopRightRadius: 7,
    borderWidth: 1.7,
  },
  modalText: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.onSurfaceVariant,
    marginBottom: 16,
  },
  modalHighlight: {
    fontFamily: monoFont,
    color: colors.primary,
    fontWeight: '600',
  },
  daysRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  dayTab: {
    flexGrow: 1,
    minWidth: 54,
    borderRadius: radii.sm,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  dayTabIdle: {
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLowest,
  },
  dayTabActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  dayTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.onSurfaceVariant,
  },
  dayTabTextActive: {
    color: colors.onPrimary,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 4,
  },
  statBox: {
    flex: 1,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLow,
    padding: 12,
  },
  statLabel: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  statValue: {
    marginTop: 4,
    fontFamily: monoFont,
    fontSize: 20,
    fontWeight: '600',
    color: colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  statValueGreen: {
    color: colors.secondary,
  },
  warningCard: {
    marginTop: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.tertiaryBorder,
    backgroundColor: colors.tertiaryBg,
    padding: 14,
  },
  warningText: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.tertiary,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  modalAction: {
    flex: 1,
  },
});

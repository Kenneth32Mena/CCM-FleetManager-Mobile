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
  return (
    <View style={styles.iconUserWrap}>
      <View style={[styles.iconUserHead, { borderColor: tint, backgroundColor: active ? tint : 'transparent' }]} />
      <View style={[styles.iconUserBody, { borderColor: tint, backgroundColor: active ? tint : 'transparent' }]} />
    </View>
  );
}

export default function HomeScreen({ user, onSignOut }) {
  const [vehicles, setVehicles] = useState([]);
  const [conductors, setConductors] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [vehicleDetailOpen, setVehicleDetailOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [history, setHistory] = useState([]);
  const [fuelVersion, setFuelVersion] = useState(0);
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

  useEffect(() => {
    let alive = true;
    async function loadVehicles() {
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
        setSelectedId(sortedVehicles[0]?.id ?? null);
      } catch (queryError) {
        if (alive) setError(`No se pudieron cargar los vehículos: ${queryError.message}`);
      }
      if (alive) setIsLoading(false);
    }
    loadVehicles();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedVehicle) {
      setHistory([]);
      return;
    }
    api.listVehicleFuelHistory(selectedVehicle.id).then(setHistory).catch(() => setHistory([]));
  }, [selectedVehicle?.id, fuelVersion]);

  function openWeekModal(vehicle) {
    setWeekError('');
    setWorkedDays([]);
    setWeekTargetId(vehicle.id);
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
      const data = await api.listVehicles();
      setVehicles(sortVehicles(data));
      if (String(selectedVehicle?.id) === String(weekTarget.id)) {
        setHistory(await api.listVehicleFuelHistory(weekTarget.id));
      }
      closeWeekModal();
    } catch (advanceError) {
      setWeekError(`No se pudo actualizar el kilometraje: ${advanceError.message}`);
    } finally {
      setWeekSubmitting(false);
    }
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
              history={history}
              setHistory={setHistory}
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
              onFuelChanged={() => setFuelVersion((current) => current + 1)}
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
          <Text style={[styles.navLabel, activeModule === 'vehicles' && styles.navLabelActive]}>Flota</Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.navItem}
          onPress={() => pressTab('fuel')}
          accessibilityRole="tab"
          accessibilityState={{ selected: activeModule === 'fuel' }}
        >
          <NavIcon type="fuel" active={activeModule === 'fuel'} />
          <Text style={[styles.navLabel, activeModule === 'fuel' && styles.navLabelActive]}>Gasolinera</Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.navItem}
          onPress={() => pressTab('account')}
          accessibilityRole="tab"
          accessibilityState={{ selected: activeModule === 'account' }}
        >
          <NavIcon type="account" active={activeModule === 'account'} />
          <Text style={[styles.navLabel, activeModule === 'account' && styles.navLabelActive]}>Cuenta</Text>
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
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 6,
    borderRadius: radii.sm,
  },
  navLabel: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 14,
    letterSpacing: 0.4,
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

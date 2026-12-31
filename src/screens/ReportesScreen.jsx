import React, { useEffect, useState } from 'react';
import { ScrollView, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { api } from '../lib/api';
import { colors, formatMileage, formatMoney, monoFont, radii, typography } from '../theme';
import {
  buildReportCsvText,
  buildReportShareText,
  daysAgoIso,
  formatIsoDate,
  formatLiters,
  originLabel,
  SERVICE_TYPE_LABELS,
  startOfMonthIso,
  startOfQuarterIso,
  todayIsoDate,
} from '../utils/format';
import AccountMenu from '../components/AccountMenu';
import Button from '../components/Button';
import Field from '../components/Field';
import Pill from '../components/Pill';
import Select from '../components/Select';

const RANGE_PRESETS = [
  { key: '30d', label: '30 días' },
  { key: 'month', label: 'Mes actual' },
  { key: 'quarter', label: 'Trimestre' },
  { key: 'all', label: 'Todo' },
];

export default function ReportesScreen({
  user,
  vehicles,
  routes,
  refreshVersion,
  onOpenAccount,
}) {
  const [filters, setFilters] = useState({
    from: startOfMonthIso(),
    to: todayIsoDate(),
    vehicleId: 'all',
    routeId: 'all',
  });
  const [activeRange, setActiveRange] = useState('month');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadReport(nextFilters = filters) {
    setLoading(true);
    setError('');
    setNotice('');
    try {
      setReport(await api.getReport(nextFilters));
    } catch (loadError) {
      setError(`No se pudo generar el reporte: ${loadError.message}`);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReport(filters);
  }, [filters.from, filters.to, filters.vehicleId, filters.routeId, refreshVersion]);

  function applyRange(key) {
    setActiveRange(key);
    const today = todayIsoDate();
    if (key === '30d') {
      setFilters((c) => ({ ...c, from: daysAgoIso(30), to: today }));
    } else if (key === 'month') {
      setFilters((c) => ({ ...c, from: startOfMonthIso(), to: today }));
    } else if (key === 'quarter') {
      setFilters((c) => ({ ...c, from: startOfQuarterIso(), to: today }));
    } else {
      setFilters((c) => ({ ...c, from: '', to: '' }));
    }
  }

  async function shareSummary() {
    if (!report) return;
    try {
      await Share.share({
        title: 'CCM FleetManager — Reporte operativo',
        message: buildReportShareText(report),
      });
    } catch (shareError) {
      setError(`No se pudo compartir el resumen: ${shareError.message}`);
    }
  }

  async function shareCsv() {
    if (!report) return;
    try {
      await Share.share({
        title: 'CCM FleetManager — Reporte CSV',
        message: buildReportCsvText(report),
      });
      setNotice('Contenido CSV listo para compartir o guardar.');
    } catch (shareError) {
      setError(`No se pudo compartir el CSV: ${shareError.message}`);
    }
  }

  const vehicleOptions = [
    { value: 'all', label: 'Toda la flota' },
    ...vehicles.map((v) => ({ value: String(v.id), label: `${v.name} (${v.plate})` })),
  ];
  const routeOptions = [
    { value: 'all', label: 'Todas las rutas' },
    ...routes.map((r) => ({ value: String(r.id), label: r.name })),
  ];
  const totals = report?.totals;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={typography.eyebrow}>Análisis de costos</Text>
          <Text style={typography.headlineLg}>Reportes</Text>
        </View>
        <AccountMenu email={user?.email} directPress onOpenAccount={onOpenAccount} />
      </View>

      <View style={styles.shareRow}>
        <Button
          variant="primary"
          size="sm"
          onPress={shareSummary}
          disabled={!report || loading}
          style={styles.flexBtn}
        >
          Compartir resumen
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onPress={shareCsv}
          disabled={!report || loading}
          style={styles.flexBtn}
        >
          Compartir CSV
        </Button>
      </View>

      {error !== '' && <Text style={styles.alertError}>{error}</Text>}
      {notice !== '' && <Text style={styles.alertSuccess}>{notice}</Text>}

      <View style={styles.filtersCard}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          {RANGE_PRESETS.map((preset) => {
            const active = activeRange === preset.key;
            return (
              <TouchableOpacity
                key={preset.key}
                activeOpacity={0.85}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => applyRange(preset.key)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{preset.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.datesRow}>
          <View style={styles.dateCol}>
            <Field
              label="Desde"
              value={filters.from}
              onChangeText={(v) => {
                setActiveRange('custom');
                setFilters((c) => ({ ...c, from: v }));
              }}
              placeholder="AAAA-MM-DD"
              style={styles.noBottomMargin}
            />
          </View>
          <View style={styles.dateCol}>
            <Field
              label="Hasta"
              value={filters.to}
              onChangeText={(v) => {
                setActiveRange('custom');
                setFilters((c) => ({ ...c, to: v }));
              }}
              placeholder="AAAA-MM-DD"
              style={styles.noBottomMargin}
            />
          </View>
        </View>

        <Select
          label="Vehículo"
          value={filters.vehicleId}
          onChange={(v) => setFilters((c) => ({ ...c, vehicleId: v || 'all' }))}
          options={vehicleOptions}
          placeholder="Toda la flota"
        />
        <Select
          label="Ruta"
          value={filters.routeId}
          onChange={(v) => setFilters((c) => ({ ...c, routeId: v || 'all' }))}
          options={routeOptions}
          placeholder="Todas las rutas"
        />
      </View>

      {loading && !report ? (
        <Text style={styles.muted}>Calculando reporte...</Text>
      ) : totals && (
        <>
          <View style={styles.kpiGrid}>
            <View style={styles.kpiCard}>
              <Text style={[styles.kpiLabel, { color: colors.primary }]}>COSTO TOTAL</Text>
              <Text style={styles.kpiVal}>{formatMoney(totals.totalCost)}</Text>
              <Text style={typography.bodySm}>Comb. + mant.</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={[styles.kpiLabel, { color: colors.secondary }]}>COMBUSTIBLE</Text>
              <Text style={styles.kpiVal}>{formatMoney(totals.fuelCost)}</Text>
              <Text style={typography.bodySm}>
                {formatLiters(totals.litersTotal)} · {totals.fuelChargesCount}
              </Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={[styles.kpiLabel, { color: colors.tertiary }]}>MANTENIMIENTO</Text>
              <Text style={styles.kpiVal}>{formatMoney(totals.maintenanceCost)}</Text>
              <Text style={typography.bodySm}>{totals.maintenanceCount} servicio(s)</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={[styles.kpiLabel, { color: colors.primary }]}>COSTO REAL / KM</Text>
              <Text style={[styles.kpiVal, { color: colors.primary }]}>
                {totals.combinedCostPerKm != null ? formatMoney(totals.combinedCostPerKm) : '—'}
              </Text>
              <Text style={typography.bodySm}>
                {formatMileage(totals.kilometersRecorded)} km
              </Text>
            </View>
          </View>

          <View style={styles.sectionBar}>
            <View style={styles.titleWithBadge}>
              <Text style={typography.headlineMd}>Resumen por unidad</Text>
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>{report.byVehicle.length}</Text>
              </View>
            </View>
          </View>

          <View style={styles.listGap}>
            {report.byVehicle.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>No hay unidades que coincidan con los filtros.</Text>
              </View>
            ) : report.byVehicle.map((row) => (
              <View key={row.vehicleId} style={styles.rowCard}>
                <View style={styles.rowTop}>
                  <View style={styles.rowTitleBlock}>
                    <Text style={styles.rowTitle}>{row.vehicleAlias}</Text>
                    <Text style={styles.monoMeta}>{row.plate} · {row.routeName}</Text>
                  </View>
                  <Text style={styles.rowTotal}>{formatMoney(row.totalCost)}</Text>
                </View>

                <View style={styles.metricsGrid}>
                  <View style={styles.metricCol}>
                    <Text style={styles.metricLabel}>Km reg.</Text>
                    <Text style={styles.metricVal}>{formatMileage(row.kilometersRecorded)}</Text>
                  </View>
                  <View style={styles.metricCol}>
                    <Text style={styles.metricLabel}>Comb.</Text>
                    <Text style={styles.metricVal}>{formatMoney(row.fuelCost)}</Text>
                  </View>
                  <View style={styles.metricCol}>
                    <Text style={styles.metricLabel}>Mant.</Text>
                    <Text style={styles.metricVal}>{formatMoney(row.maintenanceCost)}</Text>
                  </View>
                  <View style={styles.metricCol}>
                    <Text style={styles.metricLabel}>km/L</Text>
                    <Text style={[styles.metricVal, { color: colors.secondary }]}>
                      {row.avgKmPerLiter != null ? row.avgKmPerLiter.toFixed(1) : '—'}
                    </Text>
                  </View>
                  <View style={styles.metricCol}>
                    <Text style={styles.metricLabel}>Litros</Text>
                    <Text style={styles.metricVal}>{formatLiters(row.litersTotal)}</Text>
                  </View>
                  <View style={styles.metricCol}>
                    <Text style={styles.metricLabel}>C$/km comb.</Text>
                    <Text style={styles.metricVal}>
                      {row.combinedCostPerKm != null ? formatMoney(row.combinedCostPerKm) : '—'}
                    </Text>
                  </View>
                </View>
              </View>
            ))}

            <View style={[styles.rowCard, styles.totalCard]}>
              <View style={styles.rowTop}>
                <View style={styles.rowTitleBlock}>
                  <Text style={styles.totalLabel}>TOTAL FLOTA</Text>
                  <Text style={styles.monoMeta}>
                    {totals.vehiclesCount} unidad(es) · {totals.avgKmPerLiter != null ? `${totals.avgKmPerLiter.toFixed(1)} km/L` : '—'}
                  </Text>
                </View>
                <Text style={styles.totalAmount}>{formatMoney(totals.totalCost)}</Text>
              </View>
            </View>
          </View>

          <View style={styles.sectionBar}>
            <View style={styles.titleWithBadge}>
              <Text style={typography.headlineMd}>Servicios en el período</Text>
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>{report.maintenanceServices.length}</Text>
              </View>
            </View>
          </View>

          {report.maintenanceServices.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>Sin servicios registrados en el período.</Text>
            </View>
          ) : (
            <View style={styles.listGap}>
              {report.maintenanceServices.map((service) => (
                <View key={service.id} style={styles.rowCard}>
                  <View style={styles.rowTop}>
                    <View style={styles.rowTitleBlock}>
                      <Text style={styles.rowTitle}>{service.name}</Text>
                      <Text style={styles.monoMeta}>
                        {service.vehicleAlias} · {formatIsoDate(service.date)} · {formatMileage(service.odometer)} km
                      </Text>
                      {service.workshop ? <Text style={styles.muted}>{service.workshop}</Text> : null}
                    </View>
                    <View style={styles.rightStack}>
                      <Text style={styles.rowAmount}>{formatMoney(service.cost)}</Text>
                      <Pill variant={service.type === 'preventivo' ? 'info' : 'warning'}>
                        {SERVICE_TYPE_LABELS[service.type] || service.type}
                      </Pill>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          )}

          <View style={styles.sectionBar}>
            <View style={styles.titleWithBadge}>
              <Text style={typography.headlineMd}>Cargas en el período</Text>
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>{report.fuelRecords.length}</Text>
              </View>
            </View>
          </View>

          {report.fuelRecords.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>Sin cargas registradas en el período.</Text>
            </View>
          ) : (
            <View style={styles.listGap}>
              {report.fuelRecords.map((record) => (
                <View key={record.id} style={styles.rowCard}>
                  <View style={styles.rowTop}>
                    <View style={styles.rowTitleBlock}>
                      <Text style={styles.rowTitle}>{record.vehicleAlias}</Text>
                      <Text style={styles.monoMeta}>
                        {formatIsoDate(record.date)} · {originLabel(record.origin)} · {formatLiters(record.liters)}
                      </Text>
                    </View>
                    <View style={styles.rightStack}>
                      <Text style={styles.rowAmount}>{formatMoney(record.amount)}</Text>
                      <Text style={[styles.monoMeta, { color: colors.secondary }]}>
                        {record.kilometersPerLiter != null ? `${record.kilometersPerLiter.toFixed(1)} km/L` : '—'}
                      </Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerText: {
    flexShrink: 1,
    gap: 2,
  },
  shareRow: {
    flexDirection: 'row',
    gap: 8,
  },
  flexBtn: {
    flex: 1,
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
  alertSuccess: {
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.secondaryBorder,
    backgroundColor: colors.secondaryBg,
    padding: 12,
    fontSize: 13,
    fontWeight: '600',
    color: colors.secondary,
  },
  filtersCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainer,
    padding: 14,
    gap: 12,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLow,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryBg,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.onSurfaceVariant,
  },
  chipTextActive: {
    color: colors.primary,
  },
  datesRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dateCol: {
    flex: 1,
  },
  noBottomMargin: {
    marginBottom: 0,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  kpiCard: {
    width: '48%',
    flexGrow: 1,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainer,
    padding: 12,
    gap: 4,
  },
  kpiLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  kpiVal: {
    fontFamily: monoFont,
    fontSize: 18,
    fontWeight: '700',
    color: colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  sectionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  titleWithBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
  listGap: {
    gap: 10,
  },
  rowCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLow,
    padding: 14,
    gap: 10,
  },
  totalCard: {
    borderColor: colors.primaryBorderSoft,
    backgroundColor: colors.surfaceContainer,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  rowTitleBlock: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.onSurface,
  },
  rowTotal: {
    fontFamily: monoFont,
    fontSize: 15,
    fontWeight: '700',
    color: colors.primary,
    fontVariant: ['tabular-nums'],
  },
  rowAmount: {
    fontFamily: monoFont,
    fontSize: 14,
    fontWeight: '600',
    color: colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  rightStack: {
    alignItems: 'flex-end',
    gap: 4,
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.4,
    color: colors.onSurface,
  },
  totalAmount: {
    fontFamily: monoFont,
    fontSize: 17,
    fontWeight: '700',
    color: colors.primary,
    fontVariant: ['tabular-nums'],
  },
  monoMeta: {
    fontFamily: monoFont,
    fontSize: 12,
    color: colors.onSurfaceVariant,
    fontVariant: ['tabular-nums'],
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    paddingTop: 10,
    gap: 8,
  },
  metricCol: {
    width: '30%',
    flexGrow: 1,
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
  emptyCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLow,
    padding: 16,
  },
  emptyText: {
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
  muted: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
});

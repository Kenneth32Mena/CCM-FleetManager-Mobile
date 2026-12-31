import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, monoFont, radii, typography } from '../theme';
import AccountMenu from '../components/AccountMenu';
import Button from '../components/Button';
import Pill from '../components/Pill';

const CATEGORY_OPTIONS = [
  { key: 'all', label: 'Todas' },
  { key: 'mantenimiento', label: 'Mantenimiento' },
  { key: 'documento', label: 'Documentos' },
  { key: 'kilometraje', label: 'Kilometraje' },
];

const SEVERITY_OPTIONS = [
  { key: 'all', label: 'Todas' },
  { key: 'critico', label: 'Críticas' },
  { key: 'atencion', label: 'Próximas' },
  { key: 'pendiente', label: 'Pendientes' },
];

function categoryLabel(category) {
  if (category === 'mantenimiento') return 'Mantenimiento';
  if (category === 'documento') return 'Documento';
  return 'Kilometraje';
}

function severityPill(severity) {
  if (severity === 'critico') return { variant: 'inactive', label: 'Crítico' };
  if (severity === 'atencion') return { variant: 'warning', label: 'Próximo' };
  return { variant: 'info', label: 'Pendiente' };
}

export default function AlertasScreen({
  user,
  alertsData,
  loading,
  error,
  onRefresh,
  onOpenVehicle,
  onRequestMileageUpdate,
  onOpenAccount,
}) {
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');

  const summary = alertsData?.summary || {
    total: 0,
    critical: 0,
    warning: 0,
    pending: 0,
    byCategory: { mantenimiento: 0, documento: 0, kilometraje: 0 },
  };
  const alerts = alertsData?.alerts || [];

  const filteredAlerts = useMemo(() => (
    alerts.filter((alert) => {
      if (categoryFilter !== 'all' && alert.category !== categoryFilter) return false;
      if (severityFilter !== 'all' && alert.severity !== severityFilter) return false;
      return true;
    })
  ), [alerts, categoryFilter, severityFilter]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={typography.eyebrow}>Centro de control</Text>
          <Text style={typography.headlineLg}>Alertas</Text>
        </View>
        <View style={styles.headerRight}>
          <Button variant="secondary" size="sm" onPress={onRefresh} loading={loading}>
            Actualizar
          </Button>
          <AccountMenu email={user?.email} directPress onOpenAccount={onOpenAccount} />
        </View>
      </View>

      {error !== '' && <Text style={styles.alertError}>{error}</Text>}

      <View style={styles.kpiGrid}>
        <View style={styles.kpiCard}>
          <Text style={[styles.kpiLabel, { color: colors.primary }]}>TOTAL ACTIVAS</Text>
          <Text style={styles.kpiVal}>{summary.total}</Text>
          <Text style={typography.bodySm}>Unidades activas</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={[styles.kpiLabel, { color: colors.error }]}>CRÍTICAS</Text>
          <Text style={[styles.kpiVal, { color: colors.error }]}>{summary.critical}</Text>
          <Text style={typography.bodySm}>Vencidas o excedidas</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={[styles.kpiLabel, { color: colors.tertiary }]}>PRÓXIMAS</Text>
          <Text style={[styles.kpiVal, { color: colors.tertiary }]}>{summary.warning}</Text>
          <Text style={typography.bodySm}>Planificar atención</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={[styles.kpiLabel, { color: colors.primary }]}>KM SEMANAL</Text>
          <Text style={styles.kpiVal}>{summary.pending}</Text>
          <Text style={typography.bodySm}>Sin carga semanal</Text>
        </View>
      </View>

      <View style={styles.filtersBox}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          {CATEGORY_OPTIONS.map((opt) => {
            const active = categoryFilter === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                activeOpacity={0.85}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setCategoryFilter(opt.key)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          {SEVERITY_OPTIONS.map((opt) => {
            const active = severityFilter === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                activeOpacity={0.85}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setSeverityFilter(opt.key)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.sectionBar}>
        <View style={styles.titleWithBadge}>
          <Text style={typography.headlineMd}>Listado</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>{filteredAlerts.length}</Text>
          </View>
        </View>
      </View>

      {loading && alerts.length === 0 ? (
        <Text style={styles.muted}>Evaluando alertas de la flota...</Text>
      ) : filteredAlerts.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>
            {alerts.length === 0 ? 'Todo al día en la flota' : 'Sin alertas con estos filtros'}
          </Text>
          <Text style={styles.emptyText}>
            {alerts.length === 0
              ? 'No hay mantenimientos vencidos, documentos por vencer ni kilometrajes semanales pendientes.'
              : 'Prueba cambiar la categoría o la severidad.'}
          </Text>
        </View>
      ) : (
        <View style={styles.listGap}>
          {filteredAlerts.map((alert) => {
            const pill = severityPill(alert.severity);
            return (
              <View key={alert.id} style={styles.alertCard}>
                <View style={styles.alertTop}>
                  <View style={styles.alertText}>
                    <Text style={styles.alertTitle}>{alert.title}</Text>
                    <Text style={styles.monoMeta}>
                      {alert.vehicleAlias} ({alert.plate}) · {categoryLabel(alert.category)}
                    </Text>
                    <Text style={styles.alertDetail}>{alert.detail}</Text>
                  </View>
                  <Pill variant={pill.variant}>{pill.label}</Pill>
                </View>
                <View style={styles.alertActions}>
                  {alert.category === 'kilometraje' && (
                    <Button
                      variant="primary"
                      size="sm"
                      onPress={() => onRequestMileageUpdate?.(alert.vehicleId)}
                      style={styles.flexBtn}
                    >
                      Registrar km
                    </Button>
                  )}
                  <Button
                    variant="secondary"
                    size="sm"
                    onPress={() => onOpenVehicle?.(alert.vehicleId, alert.targetTab)}
                    style={styles.flexBtn}
                  >
                    Ver unidad
                  </Button>
                </View>
              </View>
            );
          })}
        </View>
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
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
    fontSize: 24,
    fontWeight: '700',
    color: colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  filtersBox: {
    gap: 8,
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
  sectionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  muted: {
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
  emptyCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLow,
    padding: 20,
    gap: 6,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.onSurface,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.onSurfaceVariant,
    textAlign: 'center',
  },
  listGap: {
    gap: 10,
  },
  alertCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLow,
    padding: 14,
    gap: 10,
  },
  alertTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  alertText: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  alertTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.onSurface,
  },
  monoMeta: {
    fontFamily: monoFont,
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  alertDetail: {
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
  alertActions: {
    flexDirection: 'row',
    gap: 8,
  },
  flexBtn: {
    flex: 1,
  },
});

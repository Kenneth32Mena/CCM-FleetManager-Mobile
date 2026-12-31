import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, monoFont, radii } from '../theme';
import Pill from './Pill';

function resolveTone(status, score) {
  if (status === 'critico' || (status === undefined && Number(score) < 50)) {
    return {
      variant: 'inactive',
      dot: colors.error,
      text: colors.onErrorContainer,
      scoreText: colors.error,
      bar: colors.error,
      bg: colors.errorContainer,
      border: colors.errorBorder,
      defaultLabel: 'Crítico',
    };
  }
  if (status === 'atencion' || (status === undefined && Number(score) < 80)) {
    return {
      variant: 'warning',
      dot: colors.tertiary,
      text: colors.tertiary,
      scoreText: colors.tertiary,
      bar: colors.tertiary,
      bg: colors.tertiaryBg,
      border: colors.tertiaryBorder,
      defaultLabel: 'Atención',
    };
  }
  return {
    variant: 'active',
    dot: colors.secondary,
    text: colors.secondary,
    scoreText: colors.secondary,
    bar: colors.secondary,
    bg: colors.secondaryBg,
    border: colors.secondaryBorder,
    defaultLabel: 'Excelente',
  };
}

export default function HealthBadge({ score = 100, status, label, compact = false }) {
  const numeric = Math.max(0, Math.min(100, Math.round(Number(score ?? 100))));
  const tone = resolveTone(status, numeric);
  const displayLabel = label || tone.defaultLabel;

  if (compact) {
    return (
      <View
        style={[
          styles.compactPill,
          { backgroundColor: tone.bg, borderColor: tone.border },
        ]}
        accessibilityLabel={`Salud ${numeric} de 100, ${displayLabel}`}
      >
        <View style={[styles.compactDot, { backgroundColor: tone.dot }]} />
        <Text style={[styles.compactText, { color: tone.text }]}>{numeric}</Text>
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <Text style={styles.eyebrow}>SALUD DEL VEHÍCULO</Text>
        <Pill variant={tone.variant}>{displayLabel}</Pill>
      </View>
      <View style={styles.scoreRow}>
        <Text style={[styles.scoreValue, { color: tone.scoreText }]}>{numeric}</Text>
        <Text style={styles.scoreSuffix}>/ 100</Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${numeric}%`, backgroundColor: tone.bar }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  compactPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: radii.full,
    borderWidth: 1,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  compactDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  compactText: {
    fontFamily: monoFont,
    fontSize: 11,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  card: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLow,
    padding: 14,
    gap: 8,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
    color: colors.onSurfaceVariant,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  scoreValue: {
    fontFamily: monoFont,
    fontSize: 26,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  scoreSuffix: {
    fontFamily: monoFont,
    fontSize: 13,
    color: colors.onSurfaceVariant,
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 6,
    width: '100%',
    borderRadius: radii.full,
    backgroundColor: colors.surfaceHighest,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radii.full,
  },
});

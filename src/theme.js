import { Platform, StyleSheet } from 'react-native';

export const monoFont = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'monospace',
});

export const radii = {
  xs: 6,
  sm: 10,
  base: 12,
  md: 14,
  lg: 18,
  full: 9999,
};

export const colors = {
  // Canonical Stitch dark tokens
  primary: '#8ED5FF',
  onPrimary: '#00354A',
  primaryContainer: '#38BDF8',
  onPrimaryContainer: '#004965',
  secondary: '#4DE082',
  onSecondary: '#003919',
  secondaryContainer: '#00B55D',
  onSecondaryContainer: '#003E1C',
  tertiary: '#FFC176',
  onTertiary: '#472A00',
  tertiaryContainer: '#F1A02B',
  onTertiaryContainer: '#613B00',
  error: '#FFB4AB',
  onError: '#690005',
  errorContainer: '#93000A',
  onErrorContainer: '#FFDAD6',
  background: '#0D131E',
  onBackground: '#DDE2F2',
  surface: '#0D131E',
  surfaceLowest: '#080E19',
  surfaceLow: '#161C27',
  surfaceContainer: '#1A202B',
  surfaceHigh: '#242A36',
  surfaceHighest: '#2F3541',
  onSurface: '#DDE2F2',
  onSurfaceVariant: '#BDC8D1',
  outline: '#87929A',
  outlineVariant: '#3E484F',

  // Semantic aliases kept for compatibility
  ink: '#0D131E',
  abyss: '#080E19',
  card: '#161C27',
  elevated: '#242A36',
  frost: '#DDE2F2',
  steel: '#BDC8D1',
  muted: '#BDC8D1',
  label: '#DDE2F2',
  spec: '#BDC8D1',
  faint: '#87929A',
  arctic: '#8ED5FF',
  onArctic: '#00354A',
  mint: '#4DE082',
  dangerSoft: '#FFDAD6',
  dangerDeep: '#93000A',
  dangerText: '#FFB4AB',

  cardBg: '#1A202B',
  authCardBg: '#1A202B',
  menuBg: '#1A202B',
  backdrop: 'rgba(8,14,25,0.82)',
  border: '#3E484F',
  borderSoft: '#3E484F',
  borderField: '#3E484F',
  borderMenu: '#3E484F',
  borderDivider: '#3E484F',

  primaryBg: 'rgba(142,213,255,0.14)',
  primaryBorderSoft: 'rgba(142,213,255,0.4)',
  primaryBorderActive: 'rgba(142,213,255,0.55)',
  secondaryBg: 'rgba(77,224,130,0.15)',
  secondaryBorder: 'rgba(77,224,130,0.3)',
  tertiaryBg: 'rgba(255,193,118,0.15)',
  tertiaryBorder: 'rgba(255,193,118,0.3)',
  errorBorder: 'rgba(255,180,171,0.3)',

  arcticSoft: 'rgba(142,213,255,0.12)',
  arcticRing: 'rgba(142,213,255,0.15)',
  arcticBorder: 'rgba(142,213,255,0.4)',
  arcticHover: 'rgba(142,213,255,0.45)',
  arcticHoverStrong: 'rgba(142,213,255,0.55)',
  arcticShadow: 'rgba(56,189,248,0.12)',
  arcticTint: 'rgba(142,213,255,0.12)',
  arcticTintStrong: 'rgba(142,213,255,0.16)',
  arcticMenu: 'rgba(142,213,255,0.12)',
  mintBorder: 'rgba(77,224,130,0.3)',
  mintBg: 'rgba(77,224,130,0.15)',
  dangerBorder: 'rgba(255,180,171,0.3)',
  dangerBorderStrong: 'rgba(255,180,171,0.35)',
  dangerBg: '#93000A',
  dangerBgStrong: '#93000A',
  dangerMint: '#FFDAD6',
  warnBorder: 'rgba(255,193,118,0.3)',
  warnBg: 'rgba(255,193,118,0.15)',
  warnText: '#FFC176',
  shadow: 'rgba(0,0,0,0.45)',
  shadowStrong: 'rgba(0,0,0,0.4)',
  inactiveText: '#FFDAD6',
};

export const typography = StyleSheet.create({
  eyebrow: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 14,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.primary,
  },
  displayMobile: {
    fontSize: 30,
    fontWeight: '700',
    lineHeight: 36,
    letterSpacing: -0.4,
    color: colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  headlineLg: {
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 34,
    letterSpacing: -0.3,
    color: colors.onSurface,
  },
  headlineMd: {
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 28,
    letterSpacing: -0.2,
    color: colors.onSurface,
  },
  titleLg: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 24,
    letterSpacing: -0.1,
    color: colors.onSurface,
  },
  titleMd: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
    color: colors.onSurface,
  },
  bodyLg: {
    fontSize: 16,
    fontWeight: '400',
    lineHeight: 24,
    color: colors.onSurface,
  },
  bodyMd: {
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 20,
    color: colors.onSurface,
  },
  bodySm: {
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 16,
    letterSpacing: 0.1,
    color: colors.onSurfaceVariant,
  },
  labelLg: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
    letterSpacing: 0.1,
    color: colors.onSurface,
  },
  labelMd: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
    letterSpacing: 0.2,
    color: colors.onSurface,
  },
  labelSm: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 14,
    letterSpacing: 0.4,
    color: colors.onSurfaceVariant,
  },
  monoLg: {
    fontFamily: monoFont,
    fontSize: 24,
    fontWeight: '600',
    lineHeight: 28,
    letterSpacing: -0.2,
    color: colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  monoMd: {
    fontFamily: monoFont,
    fontSize: 15,
    fontWeight: '500',
    lineHeight: 20,
    color: colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  monoSm: {
    fontFamily: monoFont,
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 16,
    letterSpacing: 0.1,
    color: colors.onSurfaceVariant,
    fontVariant: ['tabular-nums'],
  },

  // Backwards-compatible aliases
  h1: {
    marginTop: 4,
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 34,
    letterSpacing: -0.3,
    color: colors.onSurface,
  },
  h2: {
    marginTop: 4,
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 28,
    letterSpacing: -0.2,
    color: colors.onSurface,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
    letterSpacing: 0.2,
    color: colors.onSurface,
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.onSurface,
  },
  muted: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.onSurfaceVariant,
  },
  spec: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.onSurfaceVariant,
  },
  stat: {
    fontFamily: monoFont,
    fontSize: 30,
    fontWeight: '700',
    lineHeight: 36,
    letterSpacing: -0.4,
    color: colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  statSmall: {
    fontFamily: monoFont,
    fontSize: 24,
    fontWeight: '600',
    lineHeight: 28,
    letterSpacing: -0.2,
    color: colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
});

export const shared = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 24,
  },
  card: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainer,
    padding: 16,
  },
  cardPadding: {
    padding: 20,
  },
  cardCompact: {
    borderRadius: radii.md,
    padding: 12,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.backdrop,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalPanel: {
    width: '100%',
    maxWidth: 460,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainer,
    padding: 20,
  },
  modalHeading: {
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 16,
  },
  field: {
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLowest,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 14,
    color: colors.onSurface,
  },
  fieldFocused: {
    borderColor: colors.primary,
  },
  fieldBlock: {
    marginBottom: 12,
  },
  select: {
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLowest,
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  alert: {
    marginBottom: 12,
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
  alertWarn: {
    backgroundColor: colors.tertiaryBg,
    borderColor: colors.tertiaryBorder,
    color: colors.tertiary,
  },
  warningCard: {
    marginTop: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.tertiaryBorder,
    backgroundColor: colors.tertiaryBg,
    padding: 16,
  },
  warningText: {
    fontSize: 14,
    color: colors.tertiary,
    lineHeight: 20,
  },
  statCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainer,
    padding: 12,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    paddingTop: 16,
    marginTop: 16,
  },
});

export function shadowPrimary() {
  return {};
}

export function shadowModal() {
  return {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 10,
  };
}

export function formatMileage(value) {
  return new Intl.NumberFormat('es-NI').format(Number(value) || 0);
}

export function formatMoney(value) {
  if (value === null || value === undefined || value === '') return '—';
  return `C$ ${Number(value).toLocaleString('es-NI', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function shortUserName(email) {
  const raw = (email || '').split('@')[0].trim();
  if (!raw) return 'Usuario';
  const cleaned = raw.replace(/[0-9._-]+$/, '') || raw;
  const word = cleaned.split(/[._-]/)[0] || cleaned;
  return word.charAt(0).toUpperCase() + word.slice(1);
}

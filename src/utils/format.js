export const MONTHS_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export const REASON_LABELS = { ruta: 'Ruta', manual: 'Manual', ajuste: 'Ajuste', carga: 'Carga' };

export function pad2(value) {
  return String(value).padStart(2, '0');
}

export function isoWeekNumber(date) {
  const target = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNumber = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNumber);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  return Math.ceil((((target - yearStart) / 86400000) + 1) / 7);
}

export function weekRangeLabel(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate() - ((date.getDay() + 6) % 7));
  const friday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 4);
  const range = monday.getMonth() === friday.getMonth()
    ? `${MONTHS_SHORT[monday.getMonth()]} ${pad2(monday.getDate())} - ${pad2(friday.getDate())}`
    : `${MONTHS_SHORT[monday.getMonth()]} ${pad2(monday.getDate())} - ${MONTHS_SHORT[friday.getMonth()]} ${pad2(friday.getDate())}`;
  return `Semana ${isoWeekNumber(date)}: ${range} ${monday.getFullYear()}`;
}

export function formatShortDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('es-NI', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function sortVehicles(list) {
  return [...list].sort((a, b) => {
    const activeDiff = (a.active === false ? 1 : 0) - (b.active === false ? 1 : 0);
    if (activeDiff !== 0) return activeDiff;
    return (a.name || '').localeCompare(b.name || '');
  });
}

export function toDateInput(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function numberLabel(value) {
  if (value === null || value === undefined || value === '') return '—';
  return Number(value).toLocaleString('es-NI', { maximumFractionDigits: 3 });
}

export function formatDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('es-NI', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function originLabel(origin) {
  return origin === 'flota' ? 'Flota' : 'Individual';
}

export function optionalNumber(value) {
  return value === '' ? null : Number(value);
}

export function startOfWeek() {
  const now = new Date();
  const offset = (now.getDay() + 6) % 7;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
  monday.setHours(0, 0, 0, 0);
  return monday;
}

export function needsMileageUpdate(vehicle, routes) {
  if (vehicle.active === false) return false;
  const route = routes.find((item) => String(item.id) === String(vehicle.routeId));
  if (!route || !(Number(route.kilometersPerDay) > 0)) return false;
  if (!vehicle.lastMileageUpdate) return true;
  const last = new Date(vehicle.lastMileageUpdate);
  if (Number.isNaN(last.getTime())) return true;
  return last < startOfWeek();
}

export const WEEK_DAYS = [
  { key: 'lunes', label: 'Lun' },
  { key: 'martes', label: 'Mar' },
  { key: 'miercoles', label: 'Mié' },
  { key: 'jueves', label: 'Jue' },
  { key: 'viernes', label: 'Vie' },
];

export const DOCUMENT_TYPE_OPTIONS = [
  { value: 'seguro', label: 'Seguro obligatorio' },
  { value: 'circulacion', label: 'Circulación' },
  { value: 'inspeccion_mecanica', label: 'Inspección mecánica' },
  { value: 'emision_gases', label: 'Emisión de gases' },
  { value: 'rodamiento', label: 'Rodamiento' },
  { value: 'otro', label: 'Otro' },
];

export const MAINTENANCE_CATEGORIES = [
  { value: 'motor', label: 'Motor' },
  { value: 'combustible', label: 'Combustible' },
  { value: 'seguridad', label: 'Seguridad / Frenos' },
  { value: 'llantas', label: 'Llantas' },
  { value: 'electrico', label: 'Sistema eléctrico' },
  { value: 'suspension', label: 'Suspensión y dirección' },
  { value: 'general', label: 'General' },
];

export const SERVICE_TYPE_LABELS = {
  preventivo: 'Preventivo',
  correctivo: 'Correctivo',
};

export function todayIsoDate() {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

export function daysAgoIso(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function startOfMonthIso() {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-01`;
}

export function startOfQuarterIso() {
  const now = new Date();
  const quarterMonth = Math.floor(now.getMonth() / 3) * 3;
  return `${now.getFullYear()}-${pad2(quarterMonth + 1)}-01`;
}

export function formatIsoDate(value) {
  if (!value) return '—';
  const raw = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? `${value}T12:00:00`
    : value;
  const date = raw instanceof Date ? raw : new Date(raw);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('es-NI', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatLiters(value) {
  if (value === null || value === undefined || value === '') return '—';
  return `${Number(value).toLocaleString('es-NI', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} L`;
}

export function isSafeExternalUrl(url) {
  if (!url) return false;
  const trimmed = String(url).trim();
  if (!/^https?:\/\/\S+$/i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return /^https?:\/\/[^/\s]+/i.test(trimmed);
  }
}

function moneyTxt(value) {
  if (value === null || value === undefined || value === '') return '—';
  return `C$ ${Number(value || 0).toLocaleString('es-NI', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function kmTxt(value) {
  return `${new Intl.NumberFormat('es-NI').format(Number(value) || 0)} km`;
}

function csvCell(value) {
  if (value === null || value === undefined) return '';
  let text = String(value);
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function buildReportShareText(report) {
  if (!report) return '';
  const { filters, totals, byVehicle } = report;
  const period = `${filters?.from || 'Inicio'} a ${filters?.to || 'Hoy'}`;
  const lines = [
    `CCM FleetManager — Reporte operativo (${period})`,
    `Costo total: ${moneyTxt(totals.totalCost)}`,
    `Combustible: ${moneyTxt(totals.fuelCost)} (${formatLiters(totals.litersTotal)}, ${totals.fuelChargesCount} cargas)`,
    `Mantenimiento: ${moneyTxt(totals.maintenanceCost)} (${totals.maintenanceCount} servicios)`,
    `Km registrados: ${kmTxt(totals.kilometersRecorded)}`,
    `Rendimiento promedio: ${totals.avgKmPerLiter != null ? `${totals.avgKmPerLiter.toFixed(1)} km/L` : '—'}`,
    `Costo real combinado / km: ${totals.combinedCostPerKm != null ? moneyTxt(totals.combinedCostPerKm) : '—'}`,
    '',
    'Resumen por unidad:',
  ];
  for (const row of byVehicle) {
    lines.push(
      `• ${row.vehicleAlias} (${row.plate}): ${moneyTxt(row.totalCost)} `
      + `[Comb. ${moneyTxt(row.fuelCost)} · Mant. ${moneyTxt(row.maintenanceCost)}] `
      + `· ${row.combinedCostPerKm != null ? `${moneyTxt(row.combinedCostPerKm)}/km` : '—'}`,
    );
  }
  return lines.join('\n');
}

export function buildReportCsvText(report) {
  if (!report) return '';
  const { filters, totals, byVehicle, maintenanceServices, fuelRecords } = report;
  const lines = [
    ['CCM FleetManager — Reporte operativo de flota'].map(csvCell).join(','),
    ['Periodo', `${filters?.from || 'Inicio'} a ${filters?.to || 'Hoy'}`].map(csvCell).join(','),
    '',
    [
      'Unidad', 'Placa', 'Ruta', 'Estado', 'Km registrados', 'Litros',
      'Cargas', 'Combustible (C$)', 'Servicios', 'Mantenimiento (C$)',
      'Costo total (C$)', 'Rendimiento (km/L)', 'Costo comb / km (C$)',
    ].map(csvCell).join(','),
  ];

  for (const row of byVehicle) {
    lines.push([
      row.vehicleAlias, row.plate, row.routeName, row.active ? 'Activo' : 'Inactivo',
      row.kilometersRecorded, row.litersTotal, row.fuelChargesCount, row.fuelCost,
      row.maintenanceCount, row.maintenanceCost, row.totalCost,
      row.avgKmPerLiter ?? '', row.combinedCostPerKm ?? '',
    ].map(csvCell).join(','));
  }

  lines.push([
    'TOTAL FLOTA', '', '', `${totals.vehiclesCount} unidades`,
    totals.kilometersRecorded, totals.litersTotal, totals.fuelChargesCount, totals.fuelCost,
    totals.maintenanceCount, totals.maintenanceCost, totals.totalCost,
    totals.avgKmPerLiter ?? '', totals.combinedCostPerKm ?? '',
  ].map(csvCell).join(','));

  if (maintenanceServices?.length > 0) {
    lines.push('');
    lines.push(['SERVICIOS DE MANTENIMIENTO'].map(csvCell).join(','));
    lines.push(['Fecha', 'Unidad', 'Tipo', 'Servicio', 'Odometro (km)', 'Taller', 'Costo (C$)', 'Enlace'].map(csvCell).join(','));
    for (const s of maintenanceServices) {
      lines.push([
        s.date, s.vehicleAlias, SERVICE_TYPE_LABELS[s.type] || s.type,
        s.name, s.odometer, s.workshop || '', s.cost, s.externalUrl || '',
      ].map(csvCell).join(','));
    }
  }

  if (fuelRecords?.length > 0) {
    lines.push('');
    lines.push(['CARGAS DE COMBUSTIBLE'].map(csvCell).join(','));
    lines.push(['Fecha', 'Unidad', 'Origen', 'Km', 'Litros', 'Monto (C$)', 'km/L'].map(csvCell).join(','));
    for (const r of fuelRecords) {
      lines.push([
        r.date, r.vehicleAlias, originLabel(r.origin),
        r.kilometers, r.liters, r.amount, r.kilometersPerLiter ?? '',
      ].map(csvCell).join(','));
    }
  }

  return lines.join('\n');
}

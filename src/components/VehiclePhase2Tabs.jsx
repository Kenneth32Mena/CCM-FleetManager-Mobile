import React, { useEffect, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { api } from '../lib/api';
import { colors, formatMileage, formatMoney, monoFont, radii, typography } from '../theme';
import {
  DOCUMENT_TYPE_OPTIONS,
  formatIsoDate,
  isSafeExternalUrl,
  MAINTENANCE_CATEGORIES,
  REASON_LABELS,
  SERVICE_TYPE_LABELS,
  todayIsoDate,
  toDateInput,
  weekRangeLabel,
} from '../utils/format';
import AppModal from './Modal';
import Button from './Button';
import Field from './Field';
import Pill from './Pill';
import Select from './Select';

const REASON_OPTIONS = [
  { value: 'ruta', label: 'Ruta' },
  { value: 'manual', label: 'Manual' },
  { value: 'ajuste', label: 'Ajuste' },
  { value: 'carga', label: 'Carga' },
];

const SERVICE_TYPE_OPTIONS = [
  { value: 'preventivo', label: 'Preventivo' },
  { value: 'correctivo', label: 'Correctivo' },
];

const emptyPlanForm = {
  name: '',
  category: 'motor',
  intervalKm: '5000',
  intervalMonths: '6',
  nextKm: '',
  nextDate: '',
  warnKm: '500',
  warnDays: '15',
  notes: '',
};

const emptyDocForm = {
  type: 'seguro',
  name: '',
  documentNumber: '',
  issueDate: '',
  expirationDate: '',
  warnDays: '30',
  externalUrl: '',
  notes: '',
};

function planPill(status) {
  if (status === 'vencido') return { variant: 'inactive', label: 'Vencido' };
  if (status === 'proximo') return { variant: 'warning', label: 'Próximo' };
  return { variant: 'active', label: 'Al día' };
}

function docPill(status) {
  if (status === 'vencido') return { variant: 'inactive', label: 'Vencido' };
  if (status === 'proximo') return { variant: 'warning', label: 'Próximo' };
  return { variant: 'active', label: 'Vigente' };
}

export default function VehiclePhase2Tabs({
  vehicle,
  activeTab,
  mileageHistory,
  refreshVersion,
  onDataChanged,
  onRequestWeekMileage,
}) {
  const [maintenance, setMaintenance] = useState({ plans: [], services: [] });
  const [documents, setDocuments] = useState([]);
  const [loadingMaint, setLoadingMaint] = useState(false);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [panelError, setPanelError] = useState('');
  const [panelMessage, setPanelMessage] = useState('');
  const [modalError, setModalError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [planModal, setPlanModal] = useState(null);
  const [planForm, setPlanForm] = useState(emptyPlanForm);
  const [serviceModal, setServiceModal] = useState(null);
  const [serviceForm, setServiceForm] = useState({
    planId: '',
    type: 'preventivo',
    name: '',
    date: todayIsoDate(),
    odometer: String(vehicle.currentMileage || 0),
    cost: '0',
    workshop: '',
    externalUrl: '',
    notes: '',
  });
  const [docModal, setDocModal] = useState(null);
  const [docForm, setDocForm] = useState(emptyDocForm);
  const [historyAction, setHistoryAction] = useState(null);
  const [historyForm, setHistoryForm] = useState({ mileage: '', reason: 'ruta', date: '' });
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  async function loadMaintenance() {
    setLoadingMaint(true);
    try {
      const data = await api.getVehicleMaintenance(vehicle.id);
      setMaintenance({ plans: data.plans || [], services: data.services || [] });
    } catch (loadError) {
      setPanelError(`No se pudo cargar mantenimiento: ${loadError.message}`);
    } finally {
      setLoadingMaint(false);
    }
  }

  async function loadDocuments() {
    setLoadingDocs(true);
    try {
      setDocuments(await api.listVehicleDocuments(vehicle.id));
    } catch (loadError) {
      setPanelError(`No se pudieron cargar los documentos: ${loadError.message}`);
    } finally {
      setLoadingDocs(false);
    }
  }

  useEffect(() => {
    setPanelError('');
    setPanelMessage('');
    loadMaintenance();
    loadDocuments();
  }, [vehicle.id, refreshVersion]);

  async function openLink(url) {
    if (!isSafeExternalUrl(url)) return;
    try {
      await Linking.openURL(String(url).trim());
    } catch {
      setPanelError('No se pudo abrir el enlace externo en el dispositivo.');
    }
  }

  async function applyTemplate() {
    setPanelError('');
    setPanelMessage('');
    setSubmitting(true);
    try {
      const result = await api.applyMaintenanceTemplate(vehicle.id);
      setPanelMessage(
        result.createdCount > 0
          ? `Plantilla aplicada: ${result.createdCount} rutina(s) agregada(s).`
          : 'Este vehículo ya tenía todas las rutinas de la plantilla diésel.',
      );
      await loadMaintenance();
      onDataChanged?.();
    } catch (templateError) {
      setPanelError(templateError.message);
    } finally {
      setSubmitting(false);
    }
  }

  function openCreatePlan() {
    setModalError('');
    setPlanForm(emptyPlanForm);
    setPlanModal({ id: null });
  }

  function openEditPlan(plan) {
    setModalError('');
    setPlanForm({
      name: plan.name || '',
      category: plan.category || 'general',
      intervalKm: plan.intervalKm != null ? String(plan.intervalKm) : '',
      intervalMonths: plan.intervalMonths != null ? String(plan.intervalMonths) : '',
      nextKm: plan.nextKm != null ? String(plan.nextKm) : '',
      nextDate: plan.nextDate || '',
      warnKm: String(plan.warnKm ?? 500),
      warnDays: String(plan.warnDays ?? 15),
      notes: plan.notes || '',
    });
    setPlanModal({ id: plan.id });
  }

  async function submitPlan() {
    setModalError('');
    if (!planForm.name.trim()) {
      setModalError('El nombre de la rutina es obligatorio.');
      return;
    }
    if (!planForm.intervalKm.trim() && !planForm.intervalMonths.trim()) {
      setModalError('Define al menos un intervalo por km o por meses.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        name: planForm.name.trim(),
        category: planForm.category || 'general',
        intervalKm: planForm.intervalKm.trim() === '' ? null : Number(planForm.intervalKm),
        intervalMonths: planForm.intervalMonths.trim() === '' ? null : Number(planForm.intervalMonths),
        nextKm: planForm.nextKm.trim() === '' ? null : Number(planForm.nextKm),
        nextDate: planForm.nextDate.trim() === '' ? null : planForm.nextDate.trim(),
        warnKm: planForm.warnKm.trim() === '' ? 0 : Number(planForm.warnKm),
        warnDays: planForm.warnDays.trim() === '' ? 0 : Number(planForm.warnDays),
        notes: planForm.notes.trim() || null,
      };
      if (planModal.id) {
        await api.updateMaintenancePlan(planModal.id, payload);
        setPanelMessage('Rutina de mantenimiento actualizada.');
      } else {
        await api.createMaintenancePlan(vehicle.id, payload);
        setPanelMessage('Rutina de mantenimiento creada.');
      }
      setPlanModal(null);
      await loadMaintenance();
      onDataChanged?.();
    } catch (saveError) {
      setModalError(saveError.message);
    } finally {
      setSubmitting(false);
    }
  }

  function openCreateService(linkedPlan = null) {
    setModalError('');
    setServiceForm({
      planId: linkedPlan ? String(linkedPlan.id) : '',
      type: linkedPlan ? 'preventivo' : 'correctivo',
      name: linkedPlan ? linkedPlan.name : '',
      date: todayIsoDate(),
      odometer: String(vehicle.currentMileage || 0),
      cost: '0',
      workshop: '',
      externalUrl: '',
      notes: '',
    });
    setServiceModal({ id: null });
  }

  function openEditService(service) {
    setModalError('');
    setServiceForm({
      planId: service.planId ? String(service.planId) : '',
      type: service.type || 'preventivo',
      name: service.name || '',
      date: service.date || todayIsoDate(),
      odometer: String(service.odometer ?? 0),
      cost: String(service.cost ?? 0),
      workshop: service.workshop || '',
      externalUrl: service.externalUrl || '',
      notes: service.notes || '',
    });
    setServiceModal({ id: service.id });
  }

  async function submitService() {
    setModalError('');
    if (!serviceForm.name.trim()) {
      setModalError('La descripción del servicio es obligatoria.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        planId: serviceModal.id ? undefined : (serviceForm.planId ? Number(serviceForm.planId) : null),
        type: serviceForm.type || 'preventivo',
        name: serviceForm.name.trim(),
        date: serviceForm.date.trim() || todayIsoDate(),
        odometer: Number(serviceForm.odometer),
        cost: Number(serviceForm.cost || 0),
        workshop: serviceForm.workshop.trim() || null,
        externalUrl: serviceForm.externalUrl.trim() || null,
        notes: serviceForm.notes.trim() || null,
      };
      if (serviceModal.id) {
        await api.updateMaintenanceService(serviceModal.id, payload);
        setPanelMessage('Servicio actualizado.');
      } else {
        const result = await api.createMaintenanceService(vehicle.id, payload);
        setPanelMessage(
          result.updatedPlan
            ? `Servicio registrado y "${result.updatedPlan.name}" reiniciada.`
            : 'Servicio registrado en el historial.',
        );
      }
      setServiceModal(null);
      await loadMaintenance();
      onDataChanged?.();
    } catch (saveError) {
      setModalError(saveError.message);
    } finally {
      setSubmitting(false);
    }
  }

  function openCreateDoc() {
    setModalError('');
    setDocForm(emptyDocForm);
    setDocModal({ id: null });
  }

  function openEditDoc(doc) {
    setModalError('');
    setDocForm({
      type: doc.type || 'otro',
      name: doc.name || '',
      documentNumber: doc.documentNumber || '',
      issueDate: doc.issueDate || '',
      expirationDate: doc.expirationDate || '',
      warnDays: String(doc.warnDays ?? 30),
      externalUrl: doc.externalUrl || '',
      notes: doc.notes || '',
    });
    setDocModal({ id: doc.id });
  }

  async function submitDoc() {
    setModalError('');
    if (!docForm.expirationDate.trim()) {
      setModalError('La fecha de vencimiento es obligatoria (AAAA-MM-DD).');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        type: docForm.type || 'otro',
        name: docForm.name.trim() || undefined,
        documentNumber: docForm.documentNumber.trim() || null,
        issueDate: docForm.issueDate.trim() || null,
        expirationDate: docForm.expirationDate.trim(),
        warnDays: docForm.warnDays.trim() === '' ? 30 : Number(docForm.warnDays),
        externalUrl: docForm.externalUrl.trim() || null,
        notes: docForm.notes.trim() || null,
      };
      if (docModal.id) {
        await api.updateVehicleDocument(docModal.id, payload);
        setPanelMessage('Documento actualizado.');
      } else {
        await api.createVehicleDocument(vehicle.id, payload);
        setPanelMessage('Documento registrado.');
      }
      setDocModal(null);
      await loadDocuments();
      onDataChanged?.();
    } catch (saveError) {
      setModalError(saveError.message);
    } finally {
      setSubmitting(false);
    }
  }

  function openEditHistory(entry) {
    setModalError('');
    setHistoryForm({
      mileage: String(entry.newMileage),
      reason: entry.reason || 'ruta',
      date: toDateInput(entry.date),
    });
    setHistoryAction({ type: 'edit', entry });
  }

  function openDeleteHistory(entry) {
    setModalError('');
    setHistoryAction({ type: 'delete', entry });
  }

  async function submitHistoryEdit() {
    setModalError('');
    setSubmitting(true);
    try {
      await api.updateMileageHistoryEntry(vehicle.id, historyAction.entry.id, {
        newMileage: Number(historyForm.mileage),
        reason: historyForm.reason || 'ruta',
        date: historyForm.date.trim(),
      });
      setHistoryAction(null);
      setPanelMessage('Kilometraje actualizado y cadena recalculada.');
      onDataChanged?.();
    } catch (saveError) {
      setModalError(saveError.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmDeleteHistory() {
    setModalError('');
    setSubmitting(true);
    try {
      await api.deleteMileageHistoryEntry(vehicle.id, historyAction.entry.id);
      setHistoryAction(null);
      setPanelMessage('Registro eliminado y cadena de odómetro recalculada.');
      onDataChanged?.();
    } catch (deleteError) {
      setModalError(deleteError.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmDeleteItem() {
    if (!deleteConfirm) return;
    setModalError('');
    setSubmitting(true);
    try {
      if (deleteConfirm.kind === 'plan') {
        await api.deleteMaintenancePlan(deleteConfirm.item.id);
        setPanelMessage('Rutina eliminada.');
        await loadMaintenance();
      } else if (deleteConfirm.kind === 'service') {
        await api.deleteMaintenanceService(deleteConfirm.item.id);
        setPanelMessage('Servicio eliminado.');
        await loadMaintenance();
      } else if (deleteConfirm.kind === 'document') {
        await api.deleteVehicleDocument(deleteConfirm.item.id);
        setPanelMessage('Documento eliminado.');
        await loadDocuments();
      }
      setDeleteConfirm(null);
      onDataChanged?.();
    } catch (deleteError) {
      setModalError(deleteError.message);
    } finally {
      setSubmitting(false);
    }
  }

  const planSelectOptions = maintenance.plans.map((p) => ({ value: String(p.id), label: p.name }));

  return (
    <View style={styles.section}>
      {panelError !== '' && <Text style={styles.alertError}>{panelError}</Text>}
      {panelMessage !== '' && <Text style={styles.alertSuccess}>{panelMessage}</Text>}

      {activeTab === 'mantenimiento' && (
        <View style={styles.section}>
          <View style={styles.sectionBar}>
            <View style={styles.titleWithBadge}>
              <Text style={typography.headlineMd}>Plan preventivo</Text>
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>{maintenance.plans.length}</Text>
              </View>
            </View>
          </View>

          <View style={styles.actionRow}>
            <Button variant="secondary" size="sm" onPress={applyTemplate} loading={submitting} style={styles.actionBtn}>
              Plantilla diésel
            </Button>
            <Button variant="secondary" size="sm" onPress={openCreatePlan} style={styles.actionBtn}>
              + Rutina
            </Button>
            <Button variant="primary" size="sm" onPress={() => openCreateService(null)} style={styles.actionBtn}>
              + Servicio
            </Button>
          </View>

          {loadingMaint ? (
            <Text style={styles.muted}>Cargando plan de mantenimiento...</Text>
          ) : maintenance.plans.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                Sin rutinas configuradas. Toca "Plantilla diésel" para cargar las 7 rutinas base en 1 toque.
              </Text>
            </View>
          ) : (
            <View style={styles.listGap}>
              {maintenance.plans.map((plan) => {
                const pill = planPill(plan.status);
                return (
                  <View key={plan.id} style={styles.itemCard}>
                    <View style={styles.itemTop}>
                      <View style={styles.itemHeaderText}>
                        <Text style={styles.itemTitle}>{plan.name}</Text>
                        <Text style={styles.itemSub}>
                          Cada {plan.intervalKm ? `${formatMileage(plan.intervalKm)} km` : ''}
                          {plan.intervalKm && plan.intervalMonths ? ' o ' : ''}
                          {plan.intervalMonths ? `${plan.intervalMonths} mes(es)` : ''}
                        </Text>
                      </View>
                      <Pill variant={pill.variant}>{pill.label}</Pill>
                    </View>

                    <View style={styles.metricsRow}>
                      <View style={styles.metricCol}>
                        <Text style={styles.metricLabel}>Próx. km</Text>
                        <Text style={styles.metricVal}>
                          {plan.nextKm != null ? `${formatMileage(plan.nextKm)}` : '—'}
                        </Text>
                      </View>
                      <View style={styles.metricCol}>
                        <Text style={styles.metricLabel}>Resta km</Text>
                        <Text
                          style={[
                            styles.metricVal,
                            plan.kmRemaining != null && plan.kmRemaining <= 0 && styles.textError,
                            plan.kmRemaining != null && plan.kmRemaining > 0 && plan.kmRemaining <= plan.warnKm && styles.textWarn,
                          ]}
                        >
                          {plan.kmRemaining != null
                            ? (plan.kmRemaining <= 0 ? `-${formatMileage(Math.abs(plan.kmRemaining))}` : formatMileage(plan.kmRemaining))
                            : '—'}
                        </Text>
                      </View>
                      <View style={styles.metricCol}>
                        <Text style={styles.metricLabel}>Próx. fecha</Text>
                        <Text style={styles.metricVal}>
                          {plan.nextDate ? formatIsoDate(plan.nextDate) : '—'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.cardActions}>
                      <Button variant="primary" size="sm" onPress={() => openCreateService(plan)} style={styles.cardActionMain}>
                        Registrar servicio
                      </Button>
                      <Button variant="secondary" size="sm" onPress={() => openEditPlan(plan)}>
                        Editar
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onPress={() => {
                          setModalError('');
                          setDeleteConfirm({ kind: 'plan', item: plan, label: plan.name });
                        }}
                      >
                        Borrar
                      </Button>
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          <View style={styles.subSectionHeader}>
            <View style={styles.titleWithBadge}>
              <Text style={typography.headlineMd}>Servicios realizados</Text>
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>{maintenance.services.length}</Text>
              </View>
            </View>
          </View>

          {maintenance.services.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>Sin servicios registrados todavía.</Text>
            </View>
          ) : (
            <View style={styles.listGap}>
              {maintenance.services.map((service) => (
                <View key={service.id} style={styles.itemCard}>
                  <View style={styles.itemTop}>
                    <View style={styles.itemHeaderText}>
                      <Text style={styles.itemTitle}>{service.name}</Text>
                      <Text style={styles.monoMeta}>
                        {formatIsoDate(service.date)} · {formatMileage(service.odometer)} km · {formatMoney(service.cost)}
                      </Text>
                      {service.workshop ? <Text style={styles.itemSub}>{service.workshop}</Text> : null}
                      {service.notes ? <Text style={styles.itemNotes}>{service.notes}</Text> : null}
                    </View>
                    <Pill variant={service.type === 'preventivo' ? 'info' : 'warning'}>
                      {SERVICE_TYPE_LABELS[service.type] || service.type}
                    </Pill>
                  </View>
                  <View style={styles.cardActions}>
                    {isSafeExternalUrl(service.externalUrl) && (
                      <Button variant="secondary" size="sm" onPress={() => openLink(service.externalUrl)}>
                        Comprobante
                      </Button>
                    )}
                    <Button variant="secondary" size="sm" onPress={() => openEditService(service)}>
                      Editar
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onPress={() => {
                        setModalError('');
                        setDeleteConfirm({ kind: 'service', item: service, label: service.name });
                      }}
                    >
                      Borrar
                    </Button>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      )}

      {activeTab === 'documentos' && (
        <View style={styles.section}>
          <View style={styles.sectionBar}>
            <View style={styles.titleWithBadge}>
              <Text style={typography.headlineMd}>Documentos</Text>
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>{documents.length}</Text>
              </View>
            </View>
            <Button variant="primary" size="sm" onPress={openCreateDoc}>+ Agregar</Button>
          </View>

          {loadingDocs ? (
            <Text style={styles.muted}>Cargando documentos...</Text>
          ) : documents.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                Sin documentos registrados (Seguro obligatorio, Circulación, Inspección mecánica, Emisión de gases, Rodamiento).
              </Text>
            </View>
          ) : (
            <View style={styles.listGap}>
              {documents.map((doc) => {
                const pill = docPill(doc.status);
                return (
                  <View key={doc.id} style={styles.itemCard}>
                    <View style={styles.itemTop}>
                      <View style={styles.itemHeaderText}>
                        <Text style={styles.itemTitle}>{doc.name}</Text>
                        <Text style={styles.monoMeta}>
                          {doc.typeLabel}
                          {doc.documentNumber ? ` · N.º ${doc.documentNumber}` : ''}
                        </Text>
                        <Text style={styles.itemSub}>
                          Vence {formatIsoDate(doc.expirationDate)}
                          {doc.daysRemaining != null
                            ? (doc.daysRemaining < 0
                              ? ` (venció hace ${Math.abs(doc.daysRemaining)} d)`
                              : doc.daysRemaining === 0
                                ? ' (vence hoy)'
                                : ` (${doc.daysRemaining} d restantes)`)
                            : ''}
                        </Text>
                        {doc.notes ? <Text style={styles.itemNotes}>{doc.notes}</Text> : null}
                      </View>
                      <Pill variant={pill.variant}>{pill.label}</Pill>
                    </View>
                    <View style={styles.cardActions}>
                      {isSafeExternalUrl(doc.externalUrl) && (
                        <Button variant="secondary" size="sm" onPress={() => openLink(doc.externalUrl)}>
                          Ver archivo
                        </Button>
                      )}
                      <Button variant="secondary" size="sm" onPress={() => openEditDoc(doc)}>
                        Editar
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onPress={() => {
                          setModalError('');
                          setDeleteConfirm({ kind: 'document', item: doc, label: doc.name });
                        }}
                      >
                        Borrar
                      </Button>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      )}

      {activeTab === 'kilometraje' && (
        <View style={styles.section}>
          <View style={styles.sectionBar}>
            <View style={styles.titleWithBadge}>
              <Text style={typography.headlineMd}>Historial de km</Text>
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>{mileageHistory.length}</Text>
              </View>
            </View>
            <Button variant="primary" size="sm" onPress={() => onRequestWeekMileage?.(vehicle)}>
              + Días
            </Button>
          </View>

          {mileageHistory.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>Sin movimientos registrados en el odómetro virtual.</Text>
            </View>
          ) : (
            <View style={styles.listGap}>
              {mileageHistory.map((entry) => (
                <View key={entry.id} style={styles.itemCard}>
                  <View style={styles.itemTop}>
                    <View style={styles.itemHeaderText}>
                      <Text style={styles.itemTitle}>
                        {weekRangeLabel(entry.date) || formatIsoDate(entry.date)}
                      </Text>
                      <Text style={styles.monoMeta}>
                        {formatMileage(entry.previousMileage)} → {formatMileage(entry.newMileage)} km{' '}
                        <Text style={styles.textGreen}>
                          {Number(entry.delta) >= 0 ? '+' : ''}{formatMileage(entry.delta)} km
                        </Text>
                      </Text>
                    </View>
                    <Pill variant="info">{REASON_LABELS[entry.reason] || entry.reason}</Pill>
                  </View>
                  <View style={styles.cardActions}>
                    <Button variant="secondary" size="sm" onPress={() => openEditHistory(entry)}>
                      Editar
                    </Button>
                    <Button variant="danger" size="sm" onPress={() => openDeleteHistory(entry)}>
                      Borrar
                    </Button>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      )}

      <AppModal
        visible={Boolean(planModal)}
        onClose={() => setPlanModal(null)}
        eyebrow={`Plan preventivo · ${vehicle.name}`}
        title={planModal?.id ? 'Editar rutina' : 'Nueva rutina'}
      >
        <ScrollView style={styles.formScroll} nestedScrollEnabled keyboardShouldPersistTaps="handled">
          <Field
            label="Nombre"
            value={planForm.name}
            onChangeText={(v) => setPlanForm((c) => ({ ...c, name: v }))}
            placeholder="Ej. Cambio de aceite y filtro"
          />
          <Select
            label="Categoría"
            value={planForm.category}
            onChange={(v) => setPlanForm((c) => ({ ...c, category: v || 'general' }))}
            options={MAINTENANCE_CATEGORIES}
            style={styles.fieldGap}
          />
          <Field
            label="Intervalo (km)"
            value={planForm.intervalKm}
            onChangeText={(v) => setPlanForm((c) => ({ ...c, intervalKm: v }))}
            keyboardType="numeric"
            placeholder="Opcional si usa meses"
          />
          <Field
            label="Intervalo (meses)"
            value={planForm.intervalMonths}
            onChangeText={(v) => setPlanForm((c) => ({ ...c, intervalMonths: v }))}
            keyboardType="numeric"
            placeholder="Opcional si usa km"
          />
          <Field
            label="Próximo km (vacío = calcular)"
            value={planForm.nextKm}
            onChangeText={(v) => setPlanForm((c) => ({ ...c, nextKm: v }))}
            keyboardType="numeric"
          />
          <Field
            label="Próxima fecha (AAAA-MM-DD)"
            value={planForm.nextDate}
            onChangeText={(v) => setPlanForm((c) => ({ ...c, nextDate: v }))}
            placeholder="Vacío = calcular automático"
          />
          <Field
            label="Aviso anticipado (km)"
            value={planForm.warnKm}
            onChangeText={(v) => setPlanForm((c) => ({ ...c, warnKm: v }))}
            keyboardType="numeric"
          />
          <Field
            label="Aviso anticipado (días)"
            value={planForm.warnDays}
            onChangeText={(v) => setPlanForm((c) => ({ ...c, warnDays: v }))}
            keyboardType="numeric"
          />
          <Field
            label="Notas"
            value={planForm.notes}
            onChangeText={(v) => setPlanForm((c) => ({ ...c, notes: v }))}
            multiline
          />
          {modalError !== '' && <Text style={styles.modalWarn}>{modalError}</Text>}
        </ScrollView>
        <View style={styles.modalActions}>
          <Button variant="secondary" onPress={() => setPlanModal(null)} style={styles.flexBtn}>Cancelar</Button>
          <Button variant="primary" onPress={submitPlan} loading={submitting} style={styles.flexBtn}>
            {planModal?.id ? 'Guardar' : 'Crear'}
          </Button>
        </View>
      </AppModal>

      <AppModal
        visible={Boolean(serviceModal)}
        onClose={() => setServiceModal(null)}
        eyebrow={`Mantenimiento · ${vehicle.name}`}
        title={serviceModal?.id ? 'Editar servicio' : 'Registrar servicio'}
      >
        <ScrollView style={styles.formScroll} nestedScrollEnabled keyboardShouldPersistTaps="handled">
          {!serviceModal?.id && (
            <Select
              label="Rutina vinculada (opcional)"
              value={serviceForm.planId}
              onChange={(nextId) => {
                const match = maintenance.plans.find((p) => String(p.id) === String(nextId));
                setServiceForm((c) => ({
                  ...c,
                  planId: nextId,
                  type: match ? 'preventivo' : c.type,
                  name: match ? match.name : c.name,
                }));
              }}
              options={planSelectOptions}
              placeholder="Sin rutina (correctivo / independiente)"
              style={styles.fieldGap}
            />
          )}
          <Select
            label="Tipo de servicio"
            value={serviceForm.type}
            onChange={(v) => setServiceForm((c) => ({ ...c, type: v || 'preventivo' }))}
            options={SERVICE_TYPE_OPTIONS}
            style={styles.fieldGap}
          />
          <Field
            label="Descripción"
            value={serviceForm.name}
            onChangeText={(v) => setServiceForm((c) => ({ ...c, name: v }))}
            placeholder="Ej. Cambio de aceite 15W-40"
          />
          <Field
            label="Fecha (AAAA-MM-DD)"
            value={serviceForm.date}
            onChangeText={(v) => setServiceForm((c) => ({ ...c, date: v }))}
            placeholder="2026-12-31"
          />
          <Field
            label="Odómetro al servicio (km)"
            value={serviceForm.odometer}
            onChangeText={(v) => setServiceForm((c) => ({ ...c, odometer: v }))}
            keyboardType="numeric"
          />
          <Field
            label="Costo (C$)"
            value={serviceForm.cost}
            onChangeText={(v) => setServiceForm((c) => ({ ...c, cost: v }))}
            keyboardType="numeric"
          />
          <Field
            label="Taller / Proveedor"
            value={serviceForm.workshop}
            onChangeText={(v) => setServiceForm((c) => ({ ...c, workshop: v }))}
            placeholder="Opcional"
          />
          <Field
            label="Enlace factura / Drive (opcional)"
            value={serviceForm.externalUrl}
            onChangeText={(v) => setServiceForm((c) => ({ ...c, externalUrl: v }))}
            placeholder="https://drive.google.com/..."
            autoCapitalize="none"
            keyboardType="url"
          />
          <Field
            label="Notas"
            value={serviceForm.notes}
            onChangeText={(v) => setServiceForm((c) => ({ ...c, notes: v }))}
            multiline
          />
          {modalError !== '' && <Text style={styles.modalWarn}>{modalError}</Text>}
        </ScrollView>
        <View style={styles.modalActions}>
          <Button variant="secondary" onPress={() => setServiceModal(null)} style={styles.flexBtn}>Cancelar</Button>
          <Button variant="primary" onPress={submitService} loading={submitting} style={styles.flexBtn}>
            Guardar
          </Button>
        </View>
      </AppModal>

      <AppModal
        visible={Boolean(docModal)}
        onClose={() => setDocModal(null)}
        eyebrow={`Documentos · ${vehicle.name}`}
        title={docModal?.id ? 'Editar documento' : 'Agregar documento'}
      >
        <ScrollView style={styles.formScroll} nestedScrollEnabled keyboardShouldPersistTaps="handled">
          <Select
            label="Tipo de documento"
            value={docForm.type}
            onChange={(v) => setDocForm((c) => ({ ...c, type: v || 'otro' }))}
            options={DOCUMENT_TYPE_OPTIONS}
            style={styles.fieldGap}
          />
          <Field
            label="Nombre personalizado (opcional)"
            value={docForm.name}
            onChangeText={(v) => setDocForm((c) => ({ ...c, name: v }))}
            placeholder="Vacío = usa nombre del tipo"
          />
          <Field
            label="Número de documento"
            value={docForm.documentNumber}
            onChangeText={(v) => setDocForm((c) => ({ ...c, documentNumber: v }))}
            placeholder="POL-2026-0041"
          />
          <Field
            label="Fecha de emisión (AAAA-MM-DD)"
            value={docForm.issueDate}
            onChangeText={(v) => setDocForm((c) => ({ ...c, issueDate: v }))}
            placeholder="Opcional"
          />
          <Field
            label="Fecha de vencimiento (AAAA-MM-DD)"
            value={docForm.expirationDate}
            onChangeText={(v) => setDocForm((c) => ({ ...c, expirationDate: v }))}
            placeholder="2027-12-31"
          />
          <Field
            label="Aviso previo (días)"
            value={docForm.warnDays}
            onChangeText={(v) => setDocForm((c) => ({ ...c, warnDays: v }))}
            keyboardType="numeric"
          />
          <Field
            label="Enlace externo (Drive / PDF)"
            value={docForm.externalUrl}
            onChangeText={(v) => setDocForm((c) => ({ ...c, externalUrl: v }))}
            placeholder="https://drive.google.com/..."
            autoCapitalize="none"
            keyboardType="url"
          />
          <Field
            label="Notas"
            value={docForm.notes}
            onChangeText={(v) => setDocForm((c) => ({ ...c, notes: v }))}
            multiline
          />
          {modalError !== '' && <Text style={styles.modalWarn}>{modalError}</Text>}
        </ScrollView>
        <View style={styles.modalActions}>
          <Button variant="secondary" onPress={() => setDocModal(null)} style={styles.flexBtn}>Cancelar</Button>
          <Button variant="primary" onPress={submitDoc} loading={submitting} style={styles.flexBtn}>
            Guardar
          </Button>
        </View>
      </AppModal>

      <AppModal
        visible={historyAction?.type === 'edit'}
        onClose={() => setHistoryAction(null)}
        eyebrow="Historial de kilometraje"
        title="Editar registro"
      >
        <Text style={styles.modalText}>
          {historyAction?.entry ? weekRangeLabel(historyAction.entry.date) : ''} · {vehicle.name}
        </Text>
        <Field
          label="Kilometraje registrado"
          value={historyForm.mileage}
          onChangeText={(v) => setHistoryForm((c) => ({ ...c, mileage: v }))}
          keyboardType="numeric"
        />
        <Field
          label="Fecha (AAAA-MM-DD)"
          value={historyForm.date}
          onChangeText={(v) => setHistoryForm((c) => ({ ...c, date: v }))}
        />
        <Select
          label="Motivo"
          value={historyForm.reason}
          onChange={(v) => setHistoryForm((c) => ({ ...c, reason: v || 'ruta' }))}
          options={REASON_OPTIONS}
          style={styles.fieldGap}
        />
        {modalError !== '' && <Text style={styles.modalWarn}>{modalError}</Text>}
        <View style={styles.modalActions}>
          <Button variant="secondary" onPress={() => setHistoryAction(null)} style={styles.flexBtn}>Cancelar</Button>
          <Button variant="primary" onPress={submitHistoryEdit} loading={submitting} style={styles.flexBtn}>
            Guardar
          </Button>
        </View>
      </AppModal>

      <AppModal
        visible={historyAction?.type === 'delete'}
        onClose={() => setHistoryAction(null)}
        eyebrow="Historial de kilometraje"
        title="Eliminar registro"
      >
        <Text style={styles.modalText}>
          ¿Eliminar el registro {historyAction?.entry ? weekRangeLabel(historyAction.entry.date) : ''} de {vehicle.name}? Se recalculará el odómetro según los registros restantes.
        </Text>
        {modalError !== '' && <Text style={styles.modalWarn}>{modalError}</Text>}
        <View style={styles.modalActions}>
          <Button variant="secondary" onPress={() => setHistoryAction(null)} style={styles.flexBtn}>Cancelar</Button>
          <Button variant="danger" onPress={confirmDeleteHistory} loading={submitting} style={styles.flexBtn}>
            Eliminar
          </Button>
        </View>
      </AppModal>

      <AppModal
        visible={Boolean(deleteConfirm)}
        onClose={() => setDeleteConfirm(null)}
        eyebrow="Confirmar eliminación"
        title={
          deleteConfirm?.kind === 'plan'
            ? 'Eliminar rutina'
            : deleteConfirm?.kind === 'service'
              ? 'Eliminar servicio'
              : 'Eliminar documento'
        }
      >
        <Text style={styles.modalText}>
          ¿Eliminar "{deleteConfirm?.label}" de {vehicle.name}? Esta acción no se puede deshacer.
        </Text>
        {modalError !== '' && <Text style={styles.modalWarn}>{modalError}</Text>}
        <View style={styles.modalActions}>
          <Button variant="secondary" onPress={() => setDeleteConfirm(null)} style={styles.flexBtn}>Cancelar</Button>
          <Button variant="danger" onPress={confirmDeleteItem} loading={submitting} style={styles.flexBtn}>
            Eliminar
          </Button>
        </View>
      </AppModal>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 12,
  },
  subSectionHeader: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  actionBtn: {
    flexGrow: 1,
  },
  listGap: {
    gap: 10,
  },
  itemCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLow,
    padding: 14,
    gap: 10,
  },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  itemHeaderText: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.onSurface,
  },
  itemSub: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  itemNotes: {
    fontSize: 12,
    color: colors.outline,
  },
  monoMeta: {
    fontFamily: monoFont,
    fontSize: 12,
    color: colors.onSurfaceVariant,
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
  metricVal: {
    fontFamily: monoFont,
    fontSize: 12,
    fontWeight: '500',
    color: colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  cardActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  cardActionMain: {
    flexGrow: 1,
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
    lineHeight: 19,
    color: colors.onSurfaceVariant,
  },
  muted: {
    fontSize: 13,
    color: colors.onSurfaceVariant,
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
  modalWarn: {
    marginTop: 6,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.tertiaryBorder,
    backgroundColor: colors.tertiaryBg,
    padding: 10,
    fontSize: 12,
    color: colors.tertiary,
  },
  modalText: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.onSurfaceVariant,
    marginBottom: 14,
  },
  formScroll: {
    maxHeight: 390,
  },
  fieldGap: {
    marginBottom: 14,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  flexBtn: {
    flex: 1,
  },
  textGreen: {
    color: colors.secondary,
  },
  textWarn: {
    color: colors.tertiary,
  },
  textError: {
    color: colors.error,
  },
});

import { useEffect, useMemo, useState } from 'react';
import { Ban, CalendarClock, Eye, Plus } from 'lucide-react';
import type { AcademicYear, Student } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { SearchInput } from '@/components/ui/SearchInput';
import { StatCard } from '@/components/ui/StatCard';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { useAuth } from '@/hooks/useAuth';
import { useDataVersion } from '@/hooks/useDataVersion';
import { useToast } from '@/hooks/useToast';
import { academicsService } from '@/services/academics.service';
import { studentsService } from '@/services/students.service';
import {
  installmentsService,
  type InstallmentPlanRow,
} from '@/services/finance.service';
import { INVOICE_STATUS_LABELS, INVOICE_STATUS_TONES } from '@/config/labels';
import { formatCurrency, formatDate, formatNumber } from '@/utils/format';
import { InstallmentModal } from '@/modules/finance/InstallmentModal';
import { CancelReasonModal } from '@/modules/finance/CancelReasonModal';

export function InstallmentsPage() {
  const { can } = useAuth();
  const version = useDataVersion();
  const toast = useToast();
  const canManage = can('finance.manage');

  const [years, setYears] = useState<AcademicYear[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [plans, setPlans] = useState<InstallmentPlanRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [yearId, setYearId] = useState('');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [detail, setDetail] = useState<InstallmentPlanRow | null>(null);
  const [cancelling, setCancelling] = useState<InstallmentPlanRow | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([academicsService.listYears(), studentsService.list()]).then(([yearList, studentList]) => {
      if (!active) return;
      setYears(yearList);
      setStudents(studentList);
      setYearId((current) => current || yearList.find((year) => year.isActive)?.id || yearList[0]?.id || '');
    });
    return () => {
      active = false;
    };
  }, [version]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    installmentsService
      .list({ academicYearId: yearId || undefined, status: status || undefined })
      .then((data) => {
        if (active) setPlans(data.plans);
      })
      .catch((error) => {
        if (active) toast.error(error instanceof Error ? error.message : 'Chargement impossible.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [yearId, status, version]);

  const filtered = useMemo(
    () =>
      plans.filter((plan) =>
        search
          ? `${plan.studentName} ${plan.label} ${plan.createdBy}`.toLowerCase().includes(search.toLowerCase())
          : true,
      ),
    [plans, search],
  );

  const totals = useMemo(() => {
    const active = filtered.filter((plan) => plan.status === 'actif');
    return {
      count: active.length,
      amount: active.reduce((sum, plan) => sum + plan.totalAmount, 0),
      paid: active.reduce((sum, plan) => sum + plan.paid, 0),
      balance: active.reduce((sum, plan) => sum + plan.balance, 0),
    };
  }, [filtered]);

  const columns: Array<Column<InstallmentPlanRow>> = [
    {
      key: 'student',
      header: 'Élève',
      render: (plan) => <span className="font-medium text-navy-900">{plan.studentName}</span>,
    },
    {
      key: 'label',
      header: 'Échéancier',
      render: (plan) => (
        <div>
          <p className="text-[13px] text-slate-700">{plan.label}</p>
          <p className="text-2xs text-slate-500">
            {formatNumber(plan.installments.length)} tranche(s) · créé le {formatDate(plan.createdAt)}
          </p>
        </div>
      ),
    },
    { key: 'total', header: 'Total', align: 'right', render: (plan) => formatCurrency(plan.totalAmount) },
    { key: 'paid', header: 'Payé', align: 'right', render: (plan) => formatCurrency(plan.paid) },
    {
      key: 'balance',
      header: 'Solde',
      align: 'right',
      render: (plan) => (
        <span className={plan.balance > 0 ? 'font-semibold text-rose-700' : 'text-slate-500'}>
          {formatCurrency(plan.balance)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Statut',
      render: (plan) => (
        <Badge
          tone={plan.status === 'actif' ? 'success' : plan.status === 'annule' ? 'danger' : 'neutral'}
        >
          {plan.status === 'actif' ? 'Actif' : plan.status === 'annule' ? 'Annulé' : 'Terminé'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (plan) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" title="Voir les tranches" onClick={() => setDetail(plan)}>
            <Eye size={14} />
          </Button>
          {canManage && plan.status === 'actif' ? (
            <Button variant="ghost" size="icon" title="Annuler l’échéancier" onClick={() => setCancelling(plan)}>
              <Ban size={14} />
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Échéanciers"
        subtitle="Rééchelonnement des dettes en tranches : les factures initiales sont annulées de façon traçable."
        actions={
          <Button icon={<Plus size={15} />} onClick={() => setModalOpen(true)} disabled={!canManage}>
            Nouvel échéancier
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Échéanciers actifs" value={formatNumber(totals.count)} icon={<CalendarClock size={15} />} />
        <StatCard label="Montant échelonné" value={formatCurrency(totals.amount)} icon={<CalendarClock size={15} />} tone="royal" />
        <StatCard label="Déjà payé" value={formatCurrency(totals.paid)} icon={<CalendarClock size={15} />} tone="emerald" />
        <StatCard label="Reste à payer" value={formatCurrency(totals.balance)} icon={<CalendarClock size={15} />} tone="amber" />
      </div>

      <Card className="my-4">
        <CardBody className="grid gap-3 sm:grid-cols-[minmax(220px,1fr)_repeat(2,minmax(160px,0.5fr))]">
          <SearchInput value={search} onChange={setSearch} placeholder="Élève, libellé…" />
          <Select label="Année" value={yearId} onChange={(event) => setYearId(event.target.value)}>
            <option value="all">Toutes les années</option>
            {years.map((year) => (
              <option key={year.id} value={year.id}>
                {year.name}
              </option>
            ))}
          </Select>
          <Select label="Statut" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">Tous</option>
            <option value="actif">Actif</option>
            <option value="termine">Terminé</option>
            <option value="annule">Annulé</option>
          </Select>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="p-0">
          <DataTable
            columns={columns}
            data={filtered}
            rowKey={(plan) => plan.id}
            loading={loading}
            emptyTitle="Aucun échéancier"
            emptyDescription="Créez un échéancier pour fractionner les dettes d’un élève."
          />
        </CardBody>
      </Card>

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail ? detail.label : 'Échéancier'}
        description={detail ? `${detail.studentName} · ${formatCurrency(detail.totalAmount)}` : undefined}
        size="lg"
        footer={
          <Button variant="ghost" onClick={() => setDetail(null)}>
            Fermer
          </Button>
        }
      >
        {detail ? (
          <>
            <DataTable
              columns={[
                { key: 'number', header: 'N°', render: (row) => `${row.number}/${detail.installments.length}` },
                { key: 'label', header: 'Tranche', render: (row) => row.label },
                { key: 'dueDate', header: 'Échéance', render: (row) => formatDate(row.dueDate) },
                { key: 'amount', header: 'Montant', align: 'right', render: (row) => formatCurrency(row.amount) },
                { key: 'balance', header: 'Solde', align: 'right', render: (row) => formatCurrency(row.balance) },
                {
                  key: 'status',
                  header: 'Statut',
                  render: (row) => (
                    <Badge tone={INVOICE_STATUS_TONES[row.status]}>{INVOICE_STATUS_LABELS[row.status]}</Badge>
                  ),
                },
              ]}
              data={detail.installments}
              rowKey={(row) => row.id}
              compact
              emptyTitle="Aucune tranche"
            />
            {detail.cancelReason ? (
              <p className="mt-3 rounded-md bg-rose-50 p-2.5 text-2xs text-rose-700">
                Annulé par {detail.cancelledBy} : {detail.cancelReason}
              </p>
            ) : null}
          </>
        ) : null}
      </Modal>

      <InstallmentModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={() => setModalOpen(false)}
        students={students}
        years={years}
        defaultYearId={yearId === 'all' ? undefined : yearId}
      />

      <CancelReasonModal
        open={Boolean(cancelling)}
        title="Annuler l’échéancier"
        description={
          cancelling
            ? `${cancelling.label} — ${cancelling.studentName}. Les tranches non payées seront annulées.`
            : undefined
        }
        onClose={() => setCancelling(null)}
        onConfirm={async (reason) => {
          if (!cancelling) return;
          try {
            await installmentsService.cancel(cancelling.id, reason);
            toast.success('Échéancier annulé.');
          } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Annulation impossible.');
            throw error;
          }
        }}
      />
    </>
  );
}

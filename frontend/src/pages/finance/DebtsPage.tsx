import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Bell, Download, PhoneCall, Wallet } from 'lucide-react';
import type { AcademicYear, Level, SchoolClass } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { SearchInput } from '@/components/ui/SearchInput';
import { StatCard } from '@/components/ui/StatCard';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { useAuth } from '@/hooks/useAuth';
import { useDataVersion } from '@/hooks/useDataVersion';
import { useToast } from '@/hooks/useToast';
import { academicsService } from '@/services/academics.service';
import {
  debtsService,
  remindersService,
  type DebtResponse,
  type DebtRow,
} from '@/services/finance.service';
import { REMINDER_CHANNEL_LABELS } from '@/config/labels';
import { exportToExcel } from '@/utils/excel';
import { formatCurrency, formatDate, formatDateTime, formatNumber, todayIso } from '@/utils/format';
import { PaymentModal } from '@/modules/finance/PaymentModal';

type Channel = 'appel' | 'sms' | 'email' | 'courrier' | 'whatsapp';

export function DebtsPage() {
  const { can } = useAuth();
  const version = useDataVersion();
  const toast = useToast();
  const canManage = can('finance.manage');

  const [years, setYears] = useState<AcademicYear[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [levels, setLevels] = useState<Level[]>([]);
  const [data, setData] = useState<DebtResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ search: '', academicYearId: '', levelId: '', classId: '', bucket: '' });
  const [payment, setPayment] = useState<{ studentId: string; invoiceId: string } | null>(null);
  const [reminding, setReminding] = useState<DebtRow | null>(null);
  const [channel, setChannel] = useState<Channel>('appel');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([academicsService.listYears(), academicsService.overview()]).then(([yearList, academic]) => {
      if (!active) return;
      setYears(yearList);
      setClasses(academic.classes);
      setLevels(academic.levels);
      setFilters((current) => ({
        ...current,
        academicYearId: current.academicYearId || yearList.find((year) => year.isActive)?.id || yearList[0]?.id || '',
      }));
    });
    return () => {
      active = false;
    };
  }, [version]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    debtsService
      .list({
        search: filters.search || undefined,
        academicYearId: filters.academicYearId || undefined,
        levelId: filters.levelId || undefined,
        classId: filters.classId || undefined,
      })
      .then((response) => {
        if (active) setData(response);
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
  }, [filters.search, filters.academicYearId, filters.levelId, filters.classId, version]);

  const rows = useMemo(() => {
    const list = data?.rows ?? [];
    if (!filters.bucket) return list;
    const bucket = data?.buckets.find((item) => item.key === filters.bucket);
    if (!bucket) return list;
    return list.filter((row) => row.daysLate >= bucket.min && row.daysLate <= bucket.max);
  }, [data, filters.bucket]);

  const filteredTotal = useMemo(() => rows.reduce((sum, row) => sum + row.balance, 0), [rows]);

  const openReminder = (row: DebtRow) => {
    setReminding(row);
    setChannel(row.parentPhone ? 'appel' : 'email');
    setMessage(
      `Bonjour ${row.parentName || 'cher parent'}, nous vous rappelons que la scolarité de ${row.studentName} présente un solde impayé de ${formatCurrency(row.balance)} pour « ${row.invoice.label} », échéance du ${formatDate(row.invoice.dueDate)}. Merci de régulariser auprès du secrétariat.`,
    );
  };

  const sendReminder = async () => {
    if (!reminding) return;
    if (!message.trim()) {
      toast.error('Le message de relance est obligatoire.');
      return;
    }
    setSaving(true);
    try {
      await remindersService.create({
        studentId: reminding.invoice.studentId,
        invoiceIds: [reminding.invoice.id],
        channel,
        message: message.trim(),
        date: todayIso(),
      });
      toast.success('Relance enregistrée.');
      setReminding(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Enregistrement impossible.');
    } finally {
      setSaving(false);
    }
  };

  const columns: Array<Column<DebtRow>> = [
    {
      key: 'student',
      header: 'Élève',
      render: (row) => (
        <div>
          <p className="font-medium text-navy-900">{row.studentName}</p>
          <p className="text-2xs text-slate-500">
            {row.matricule} · {row.className}
          </p>
        </div>
      ),
    },
    {
      key: 'parent',
      header: 'Responsable',
      render: (row) => (
        <div>
          <p className="text-slate-700">{row.parentName || '—'}</p>
          <p className="text-2xs text-slate-500">{row.parentPhone || row.parentEmail || 'Aucun contact'}</p>
        </div>
      ),
    },
    {
      key: 'invoice',
      header: 'Facture',
      render: (row) => (
        <div>
          <p className="max-w-[220px] truncate text-[13px] text-slate-700">{row.invoice.label}</p>
          <p className="text-2xs text-slate-500">Échéance {formatDate(row.invoice.dueDate)}</p>
        </div>
      ),
    },
    {
      key: 'daysLate',
      header: 'Retard',
      align: 'center',
      render: (row) => (
        <Badge tone={row.daysLate > 60 ? 'danger' : row.daysLate > 30 ? 'warning' : 'neutral'}>
          {row.daysLate > 0 ? `${formatNumber(row.daysLate)} j` : 'À échoir'}
        </Badge>
      ),
    },
    { key: 'amount', header: 'Net', align: 'right', render: (row) => formatCurrency(row.invoice.amount) },
    { key: 'paid', header: 'Payé', align: 'right', render: (row) => formatCurrency(row.paid) },
    {
      key: 'balance',
      header: 'Solde',
      align: 'right',
      render: (row) => <span className="font-semibold text-rose-700">{formatCurrency(row.balance)}</span>,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="sm" icon={<Bell size={13} />} disabled={!canManage} onClick={() => openReminder(row)}>
            Relancer
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<Wallet size={13} />}
            disabled={!canManage}
            onClick={() => setPayment({ studentId: row.invoice.studentId, invoiceId: row.invoice.id })}
          >
            Encaisser
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Dettes et recouvrement"
        subtitle="Soldes impayés par élève, ancienneté des impayés et historique des relances."
        actions={
          <Button
            variant="secondary"
            icon={<Download size={15} />}
            disabled={rows.length === 0}
            onClick={() =>
              exportToExcel(
                rows.map((row) => ({
                  Élève: row.studentName,
                  Matricule: row.matricule,
                  Classe: row.className,
                  Responsable: row.parentName,
                  Téléphone: row.parentPhone,
                  Facture: row.invoice.label,
                  Échéance: row.invoice.dueDate,
                  Jours_de_retard: row.daysLate,
                  Net: row.invoice.amount,
                  Payé: row.paid,
                  Solde: row.balance,
                })),
                'dettes-eduflow',
                'Dettes',
              )
            }
          >
            Exporter
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Encours filtré" value={formatCurrency(filteredTotal)} icon={<AlertTriangle size={15} />} tone="rose" />
        <StatCard label="Total dettes" value={formatCurrency(data?.total ?? 0)} icon={<AlertTriangle size={15} />} tone="amber" />
        <StatCard label="Dont échu" value={formatCurrency(data?.overdueTotal ?? 0)} icon={<PhoneCall size={15} />} tone="rose" />
        <StatCard label="Élèves concernés" value={formatNumber(data?.studentCount ?? 0)} icon={<PhoneCall size={15} />} />
      </div>

      <Card className="my-4">
        <CardBody>
          <div className="mb-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {(data?.buckets ?? []).map((bucket) => (
              <button
                key={bucket.key}
                type="button"
                onClick={() => setFilters((current) => ({ ...current, bucket: current.bucket === bucket.key ? '' : bucket.key }))}
                className={`rounded-md border p-3 text-left transition ${
                  filters.bucket === bucket.key ? 'border-royal-500 bg-royal-50' : 'border-line bg-white hover:border-royal-200'
                }`}
              >
                <p className="text-2xs font-medium uppercase tracking-wide text-slate-500">{bucket.label}</p>
                <p className="mt-1 text-sm font-semibold text-navy-900">{formatCurrency(bucket.amount)}</p>
                <p className="text-2xs text-slate-500">{formatNumber(bucket.count)} facture(s)</p>
              </button>
            ))}
          </div>
          <div className="grid gap-3 lg:grid-cols-[minmax(220px,1fr)_repeat(3,minmax(140px,0.6fr))]">
            <SearchInput value={filters.search} onChange={(value) => setFilters((f) => ({ ...f, search: value }))} placeholder="Élève, matricule, responsable…" />
            <Select label="Année" value={filters.academicYearId} onChange={(event) => setFilters((f) => ({ ...f, academicYearId: event.target.value }))}>
              <option value="all">Toutes les années</option>
              {years.map((year) => (
                <option key={year.id} value={year.id}>
                  {year.name}
                </option>
              ))}
            </Select>
            <Select label="Niveau" value={filters.levelId} onChange={(event) => setFilters((f) => ({ ...f, levelId: event.target.value, classId: '' }))}>
              <option value="">Tous</option>
              {levels.map((level) => (
                <option key={level.id} value={level.id}>
                  {level.name}
                </option>
              ))}
            </Select>
            <Select label="Classe" value={filters.classId} onChange={(event) => setFilters((f) => ({ ...f, classId: event.target.value }))}>
              <option value="">Toutes</option>
              {classes
                .filter((schoolClass) => !filters.levelId || schoolClass.levelId === filters.levelId)
                .map((schoolClass) => (
                  <option key={schoolClass.id} value={schoolClass.id}>
                    {schoolClass.name}
                  </option>
                ))}
            </Select>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="p-0">
          <DataTable
            columns={columns}
            data={rows}
            rowKey={(row) => row.invoice.id}
            loading={loading}
            emptyTitle="Aucune dette"
            emptyDescription="Toutes les factures échues sont réglées."
          />
        </CardBody>
      </Card>

      <Card className="mt-4">
        <CardHeader title="Historique des relances" subtitle="Chaque relance est horodatée et conservée." />
        <CardBody className="p-0">
          <DataTable
            columns={[
              { key: 'date', header: 'Date', render: (row) => formatDateTime(row.date) },
              { key: 'channel', header: 'Canal', render: (row) => REMINDER_CHANNEL_LABELS[row.channel] },
              {
                key: 'message',
                header: 'Message',
                render: (row) => <p className="max-w-xl whitespace-pre-line text-2xs text-slate-600">{row.message}</p>,
              },
              { key: 'sentBy', header: 'Émis par', render: (row) => row.sentBy },
            ]}
            data={data?.reminders ?? []}
            rowKey={(row) => row.id}
            compact
            emptyTitle="Aucune relance"
          />
        </CardBody>
      </Card>

      <Modal
        open={Boolean(reminding)}
        onClose={() => setReminding(null)}
        title="Relancer le responsable"
        description={reminding ? `${reminding.studentName} — solde ${formatCurrency(reminding.balance)}` : undefined}
        footer={
          <>
            <Button variant="ghost" onClick={() => setReminding(null)}>
              Annuler
            </Button>
            <Button icon={<Bell size={14} />} loading={saving} onClick={() => void sendReminder()}>
              Enregistrer la relance
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Select label="Canal" value={channel} onChange={(event) => setChannel(event.target.value as Channel)}>
            {Object.entries(REMINDER_CHANNEL_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          <Input label="Date" type="date" value={todayIso()} disabled />
          <Textarea label="Message" required value={message} onChange={(event) => setMessage(event.target.value)} rows={6} />
        </div>
      </Modal>

      {payment ? (
        <PaymentModal
          open
          onClose={() => setPayment(null)}
          onSaved={() => setPayment(null)}
          studentId={payment.studentId}
          invoiceIds={[payment.invoiceId]}
        />
      ) : null}
    </>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Download, FilePlus2, Printer, Receipt, Send, Wallet, XCircle } from 'lucide-react';
import type { AcademicYear, FeeCategory, Level, SchoolClass } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Input';
import { SearchInput } from '@/components/ui/SearchInput';
import { StatCard } from '@/components/ui/StatCard';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { useAuth } from '@/hooks/useAuth';
import { useDataVersion } from '@/hooks/useDataVersion';
import { useSchoolSettings } from '@/hooks/useSchoolSettings';
import { useToast } from '@/hooks/useToast';
import { academicsService } from '@/services/academics.service';
import {
  feeCategoriesService,
  invoicesService,
  type InvoiceRowModel,
} from '@/services/finance.service';
import { INVOICE_STATUS_LABELS, INVOICE_STATUS_TONES } from '@/config/labels';
import { exportToExcel } from '@/utils/excel';
import { buildInvoiceHtml, openPrintWindow } from '@/utils/finance-docs';
import { formatCurrency, formatDate } from '@/utils/format';
import { PaymentModal } from '@/modules/finance/PaymentModal';
import { InvoiceModal } from '@/modules/finance/InvoiceModal';
import { CancelReasonModal } from '@/modules/finance/CancelReasonModal';

export function BillingPage() {
  const { can } = useAuth();
  const version = useDataVersion();
  const toast = useToast();
  const settings = useSchoolSettings();
  const canManage = can('finance.manage');

  const [years, setYears] = useState<AcademicYear[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [levels, setLevels] = useState<Level[]>([]);
  const [categories, setCategories] = useState<FeeCategory[]>([]);
  const [rows, setRows] = useState<InvoiceRowModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    academicYearId: '',
    classId: '',
    levelId: '',
    status: '',
    categoryId: '',
  });
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [payment, setPayment] = useState<{ studentId: string; invoiceId: string } | null>(null);
  const [cancelling, setCancelling] = useState<InvoiceRowModel | null>(null);
  const [busyId, setBusyId] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      academicsService.listYears(),
      academicsService.overview(),
      feeCategoriesService.list(),
    ]).then(([yearList, academic, categoryList]) => {
      if (!active) return;
      setYears(yearList);
      setClasses(academic.classes);
      setLevels(academic.levels);
      setCategories(categoryList);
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
    invoicesService
      .list({
        search: filters.search || undefined,
        academicYearId: filters.academicYearId || undefined,
        classId: filters.classId || undefined,
        levelId: filters.levelId || undefined,
        status: filters.status || undefined,
        categoryId: filters.categoryId || undefined,
        includeCancelled: '1',
      })
      .then((list) => {
        if (active) setRows(list);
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
  }, [filters, version]);

  const totals = useMemo(() => {
    const active = rows.filter((row) => row.status !== 'annulee');
    return {
      invoiced: active.reduce((sum, row) => sum + row.invoice.amount, 0),
      paid: active.reduce((sum, row) => sum + row.paid, 0),
      balance: active.reduce((sum, row) => sum + row.balance, 0),
      discounts: active.reduce((sum, row) => sum + row.invoice.discountAmount, 0),
    };
  }, [rows]);

  const yearName = (id: string) => years.find((year) => year.id === id)?.name ?? '—';
  const categoryName = (id: string | null) => categories.find((category) => category.id === id)?.name ?? 'Sans catégorie';

  const printInvoice = (row: InvoiceRowModel) => {
    if (!settings) {
      toast.error('Paramètres de l’établissement indisponibles.');
      return;
    }
    openPrintWindow(
      `Facture ${row.studentName}`,
      buildInvoiceHtml(row, settings, yearName(row.invoice.academicYearId), categoryName(row.invoice.categoryId)),
    );
  };

  const handleIssue = async (row: InvoiceRowModel) => {
    setBusyId(row.invoice.id);
    try {
      await invoicesService.issue(row.invoice.id);
      toast.success('Facture émise.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Émission impossible.');
    } finally {
      setBusyId('');
    }
  };

  const columns: Array<Column<InvoiceRowModel>> = [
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
      key: 'label',
      header: 'Facture',
      render: (row) => (
        <div>
          <p className="max-w-xs truncate text-[13px] text-slate-700">{row.invoice.label}</p>
          <p className="text-2xs text-slate-500">{categoryName(row.invoice.categoryId)}</p>
        </div>
      ),
    },
    { key: 'dueDate', header: 'Échéance', render: (row) => formatDate(row.invoice.dueDate) },
    {
      key: 'net',
      header: 'Net',
      align: 'right',
      render: (row) => (
        <div>
          <p className="font-medium text-navy-900">{formatCurrency(row.invoice.amount)}</p>
          {row.invoice.discountAmount > 0 ? (
            <p className="text-2xs text-emerald-600">− {formatCurrency(row.invoice.discountAmount)}</p>
          ) : null}
        </div>
      ),
    },
    { key: 'paid', header: 'Payé', align: 'right', render: (row) => formatCurrency(row.paid) },
    {
      key: 'balance',
      header: 'Solde',
      align: 'right',
      render: (row) => (
        <span className={row.balance > 0 ? 'font-semibold text-rose-700' : 'text-slate-500'}>
          {formatCurrency(row.balance)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Statut',
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          <Badge tone={INVOICE_STATUS_TONES[row.status]}>{INVOICE_STATUS_LABELS[row.status]}</Badge>
          {row.overdue && row.status !== 'retard' && row.status !== 'annulee' ? (
            <Badge tone="danger">En retard</Badge>
          ) : null}
        </div>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" title="Imprimer / PDF" onClick={() => printInvoice(row)}>
            <Printer size={14} />
          </Button>
          {canManage && row.status === 'brouillon' ? (
            <Button
              variant="ghost"
              size="icon"
              title="Émettre la facture"
              loading={busyId === row.invoice.id}
              onClick={() => void handleIssue(row)}
            >
              <Send size={14} />
            </Button>
          ) : null}
          {canManage && row.balance > 0 && row.status !== 'annulee' && row.status !== 'brouillon' ? (
            <Button
              variant="secondary"
              size="sm"
              icon={<Wallet size={13} />}
              onClick={() => setPayment({ studentId: row.invoice.studentId, invoiceId: row.invoice.id })}
            >
              Encaisser
            </Button>
          ) : null}
          {canManage && row.status === 'brouillon' ? (
            <Button variant="ghost" size="icon" title="Annuler" onClick={() => setCancelling(row)}>
              <XCircle size={14} />
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Facturation"
        subtitle="Toutes les factures émises par élève, avec leur statut calculé à partir des paiements."
        actions={
          <>
            <Button
              variant="secondary"
              icon={<Download size={15} />}
              onClick={() =>
                exportToExcel(
                  rows.map((row) => ({
                    Élève: row.studentName,
                    Matricule: row.matricule,
                    Classe: row.className,
                    Facture: row.invoice.label,
                    Catégorie: categoryName(row.invoice.categoryId),
                    Échéance: row.invoice.dueDate,
                    Brut: row.invoice.grossAmount,
                    Réduction: row.invoice.discountAmount,
                    Net: row.invoice.amount,
                    Payé: row.paid,
                    Solde: row.balance,
                    Statut: INVOICE_STATUS_LABELS[row.status],
                  })),
                  'factures-eduflow',
                  'Factures',
                )
              }
              disabled={rows.length === 0}
            >
              Exporter
            </Button>
            <Button icon={<FilePlus2 size={15} />} onClick={() => setInvoiceOpen(true)} disabled={!canManage}>
              Nouvelle facture
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Facturé (net)" value={formatCurrency(totals.invoiced)} icon={<Receipt size={15} />} />
        <StatCard label="Encaissé" value={formatCurrency(totals.paid)} icon={<CheckCircle2 size={15} />} tone="emerald" />
        <StatCard label="Solde restant" value={formatCurrency(totals.balance)} icon={<Wallet size={15} />} tone="amber" />
        <StatCard label="Réductions" value={formatCurrency(totals.discounts)} icon={<Receipt size={15} />} tone="violet" />
      </div>

      <Card className="my-4">
        <CardBody className="grid gap-3 lg:grid-cols-[minmax(220px,1fr)_repeat(4,minmax(140px,0.7fr))]">
          <SearchInput value={filters.search} onChange={(value) => setFilters((f) => ({ ...f, search: value }))} placeholder="Élève, matricule, facture…" />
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
          <Select label="Statut" value={filters.status} onChange={(event) => setFilters((f) => ({ ...f, status: event.target.value }))}>
            <option value="">Tous</option>
            <option value="brouillon">Brouillon</option>
            <option value="emise">Émise</option>
            <option value="partielle">Partiellement payée</option>
            <option value="payee">Payée</option>
            <option value="retard">En retard</option>
            <option value="annulee">Annulée</option>
          </Select>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="p-0">
          <DataTable
            columns={columns}
            data={rows}
            rowKey={(row) => row.invoice.id}
            loading={loading}
            emptyTitle="Aucune facture"
            emptyDescription="Générez la facturation des élèves inscrits ou créez une facture individuelle."
          />
        </CardBody>
      </Card>

      <InvoiceModal open={invoiceOpen} onClose={() => setInvoiceOpen(false)} onSaved={() => undefined} />
      {payment ? (
        <PaymentModal
          open
          onClose={() => setPayment(null)}
          onSaved={() => setPayment(null)}
          studentId={payment.studentId}
          invoiceIds={[payment.invoiceId]}
        />
      ) : null}
      <CancelReasonModal
        open={Boolean(cancelling)}
        title="Annuler la facture"
        description={cancelling ? `${cancelling.invoice.label} — ${cancelling.studentName}` : undefined}
        onClose={() => setCancelling(null)}
        onConfirm={async (reason) => {
          if (!cancelling) return;
          try {
            await invoicesService.cancel(cancelling.invoice.id, reason);
            toast.success('Facture annulée et conservée dans l’historique.');
          } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Annulation impossible.');
            throw error;
          }
        }}
      />
    </>
  );
}

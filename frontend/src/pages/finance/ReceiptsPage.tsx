import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Download, Printer, Receipt, Wallet } from 'lucide-react';
import type { AcademicYear, PaymentMethod } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { SearchInput } from '@/components/ui/SearchInput';
import { StatCard } from '@/components/ui/StatCard';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { useDataVersion } from '@/hooks/useDataVersion';
import { useSchoolSettings } from '@/hooks/useSchoolSettings';
import { useToast } from '@/hooks/useToast';
import { academicsService } from '@/services/academics.service';
import { receiptsService, type PaymentRowModel } from '@/services/finance.service';
import { PAYMENT_METHOD_LABELS } from '@/config/labels';
import { buildReceiptHtml, openPrintWindow } from '@/utils/finance-docs';
import { exportToExcel } from '@/utils/excel';
import { formatCurrency, formatDate, formatNumber } from '@/utils/format';

const METHOD_OPTIONS = Object.entries(PAYMENT_METHOD_LABELS) as Array<[PaymentMethod, string]>;

export function ReceiptsPage() {
  const version = useDataVersion();
  const toast = useToast();
  const settings = useSchoolSettings();
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [rows, setRows] = useState<PaymentRowModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ search: '', method: '', from: '', to: '' });

  useEffect(() => {
    let active = true;
    academicsService.listYears().then((list) => {
      if (active) setYears(list);
    }).catch(() => undefined);
    return () => {
      active = false;
    };
  }, [version]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    receiptsService
      .list({
        search: filters.search || undefined,
        method: filters.method || undefined,
        from: filters.from || undefined,
        to: filters.to || undefined,
        status: 'valide',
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

  const total = useMemo(() => rows.reduce((sum, row) => sum + row.amount, 0), [rows]);
  const yearName = years.find((year) => year.isActive)?.name ?? '';

  const printReceipt = (row: PaymentRowModel) => {
    if (!settings) {
      toast.error('Paramètres de l’établissement indisponibles.');
      return;
    }
    openPrintWindow(`Reçu ${row.receiptNumber}`, buildReceiptHtml(row, settings, yearName));
  };

  const columns: Array<Column<PaymentRowModel>> = [
    { key: 'receipt', header: 'N° reçu', render: (row) => <span className="font-medium text-navy-900">{row.receiptNumber}</span> },
    { key: 'date', header: 'Date', render: (row) => formatDate(row.date) },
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
      key: 'invoices',
      header: 'Factures réglées',
      render: (row) => (
        <div className="space-y-0.5">
          {row.allocationsDetailed.map((allocation) => (
            <p key={allocation.invoiceId} className="max-w-[240px] truncate text-2xs text-slate-600">
              {allocation.label}
            </p>
          ))}
          {row.allocationsDetailed.length === 0 ? <span className="text-2xs text-slate-400">—</span> : null}
        </div>
      ),
    },
    { key: 'method', header: 'Mode', render: (row) => row.methodLabel },
    { key: 'cashier', header: 'Encaissé par', render: (row) => row.recordedBy },
    { key: 'amount', header: 'Montant', align: 'right', render: (row) => <span className="font-semibold text-navy-900">{formatCurrency(row.amount)}</span> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <Button variant="ghost" size="icon" title="Imprimer / PDF" onClick={() => printReceipt(row)}>
          <Printer size={14} />
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Reçus"
        subtitle="Chaque encaissement génère un reçu numéroté, imprimable ou enregistrable en PDF."
        actions={
          <Button
            variant="secondary"
            icon={<Download size={15} />}
            disabled={rows.length === 0}
            onClick={() =>
              exportToExcel(
                rows.map((row) => ({
                  Reçu: row.receiptNumber,
                  Date: row.date,
                  Élève: row.studentName,
                  Matricule: row.matricule,
                  Classe: row.className,
                  Mode: row.methodLabel,
                  Montant: row.amount,
                  Encaissé_par: row.recordedBy,
                })),
                'recus-eduflow',
                'Reçus',
              )
            }
          >
            Exporter
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Reçus émis" value={formatNumber(rows.length)} icon={<Receipt size={15} />} />
        <StatCard label="Montant total" value={formatCurrency(total)} icon={<Wallet size={15} />} tone="emerald" />
        <StatCard label="Année scolaire" value={yearName || '—'} icon={<CalendarDays size={15} />} tone="royal" />
      </div>

      <Card className="my-4">
        <CardBody className="grid gap-3 lg:grid-cols-[minmax(220px,1fr)_minmax(150px,0.6fr)_minmax(150px,0.5fr)_minmax(150px,0.5fr)]">
          <SearchInput value={filters.search} onChange={(value) => setFilters((f) => ({ ...f, search: value }))} placeholder="Élève, reçu, matricule…" />
          <Select label="Mode" value={filters.method} onChange={(event) => setFilters((f) => ({ ...f, method: event.target.value }))}>
            <option value="">Tous les modes</option>
            {METHOD_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          <Input label="Du" type="date" value={filters.from} onChange={(event) => setFilters((f) => ({ ...f, from: event.target.value }))} />
          <Input label="Au" type="date" value={filters.to} onChange={(event) => setFilters((f) => ({ ...f, to: event.target.value }))} />
        </CardBody>
      </Card>

      <Card>
        <CardBody className="p-0">
          <DataTable
            columns={columns}
            data={rows}
            rowKey={(row) => row.id}
            loading={loading}
            emptyTitle="Aucun reçu"
            emptyDescription="Les reçus sont générés automatiquement lors des encaissements."
          />
        </CardBody>
      </Card>
    </>
  );
}

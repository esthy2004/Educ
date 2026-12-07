import { useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Landmark, Wallet } from 'lucide-react';
import type { AcademicYear, Expense, PaymentMethod } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Select } from '@/components/ui/Input';
import { StatCard } from '@/components/ui/StatCard';
import { DataTable } from '@/components/ui/DataTable';
import { useDataVersion } from '@/hooks/useDataVersion';
import { useToast } from '@/hooks/useToast';
import { academicsService } from '@/services/academics.service';
import { cashSummary, type CashSummary } from '@/services/finance.service';
import { PAYMENT_METHOD_LABELS } from '@/config/labels';
import { formatCurrency, formatDate } from '@/utils/format';

const METHODS = Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[];

export function CashPage() {
  const version = useDataVersion();
  const toast = useToast();
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [yearId, setYearId] = useState('');
  const [summary, setSummary] = useState<CashSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    academicsService.listYears().then((list) => {
      if (!active) return;
      setYears(list);
      setYearId((current) => current || list.find((year) => year.isActive)?.id || list[0]?.id || '');
    });
    return () => {
      active = false;
    };
  }, [version]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    cashSummary(yearId || undefined)
      .then((data) => {
        if (active) setSummary(data);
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
  }, [yearId, version]);

  return (
    <>
      <PageHeader
        title="Caisse"
        subtitle="Trésorerie consolidée : encaissements, dépenses et solde, par mode de paiement."
        actions={
          <Select label="Année" value={yearId} onChange={(event) => setYearId(event.target.value)} fieldClassName="w-48">
            <option value="all">Toutes les années</option>
            {years.map((year) => (
              <option key={year.id} value={year.id}>
                {year.name}
              </option>
            ))}
          </Select>
        }
      />

      <div className={`grid gap-4 sm:grid-cols-2 xl:grid-cols-4 ${loading ? 'opacity-60' : ''}`}>
        <StatCard label="Entrées du jour" value={formatCurrency(summary?.todayIn ?? 0)} icon={<ArrowDownLeft size={15} />} tone="emerald" />
        <StatCard label="Sorties du jour" value={formatCurrency(summary?.todayOut ?? 0)} icon={<ArrowUpRight size={15} />} tone="rose" />
        <StatCard label="Solde de caisse" value={formatCurrency(summary?.balance ?? 0)} icon={<Wallet size={15} />} tone="royal" />
        <StatCard label="Restant à recouvrer" value={formatCurrency(summary?.outstanding ?? 0)} icon={<Landmark size={15} />} tone="amber" />
      </div>

      <Card className="mt-4">
        <CardHeader title="Répartition par mode de paiement" subtitle="Encaissements enregistrés sur la période" />
        <CardBody className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {METHODS.map((method) => (
            <div key={method} className="rounded-md border border-line p-3">
              <p className="text-2xs font-medium uppercase tracking-wide text-slate-500">
                {PAYMENT_METHOD_LABELS[method]}
              </p>
              <p className="mt-1 text-sm font-semibold text-navy-900">
                {formatCurrency(summary?.byMethod?.[method] ?? 0)}
              </p>
            </div>
          ))}
        </CardBody>
      </Card>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Derniers encaissements"
            subtitle={`Total période : ${formatCurrency(summary?.totalIn ?? 0)}`}
          />
          <CardBody className="p-0">
            <DataTable
              columns={[
                { key: 'receipt', header: 'Reçu', render: (row) => row.receiptNumber },
                { key: 'date', header: 'Date', render: (row) => formatDate(row.date) },
                { key: 'student', header: 'Élève', render: (row) => row.studentName },
                { key: 'method', header: 'Mode', render: (row) => row.methodLabel },
                { key: 'amount', header: 'Montant', align: 'right', render: (row) => formatCurrency(row.amount) },
              ]}
              data={summary?.recentPayments ?? []}
              rowKey={(row) => row.id}
              compact
              emptyTitle="Aucun encaissement"
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Dernières dépenses" subtitle={`Total période : ${formatCurrency(summary?.totalOut ?? 0)}`} />
          <CardBody className="p-0">
            <DataTable<Expense>
              columns={[
                { key: 'date', header: 'Date', render: (row) => formatDate(row.date) },
                { key: 'label', header: 'Dépense', render: (row) => row.label },
                { key: 'category', header: 'Catégorie', render: (row) => row.category },
                { key: 'method', header: 'Mode', render: (row) => row.methodLabel },
                { key: 'amount', header: 'Montant', align: 'right', render: (row) => formatCurrency(row.amount) },
              ]}
              data={summary?.recentExpenses ?? []}
              rowKey={(row) => row.id}
              compact
              emptyTitle="Aucune dépense"
            />
          </CardBody>
        </Card>
      </div>
    </>
  );
}

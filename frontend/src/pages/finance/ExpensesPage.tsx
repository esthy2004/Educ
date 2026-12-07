import { useEffect, useMemo, useState } from 'react';
import { Download, Pencil, Plus, Trash2, Wallet } from 'lucide-react';
import type { Expense, PaymentMethod } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { SearchInput } from '@/components/ui/SearchInput';
import { StatCard } from '@/components/ui/StatCard';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { useAuth } from '@/hooks/useAuth';
import { useConfirm } from '@/hooks/useConfirm';
import { useDataVersion } from '@/hooks/useDataVersion';
import { useToast } from '@/hooks/useToast';
import { expensesService } from '@/services/finance.service';
import { PAYMENT_METHOD_LABELS } from '@/config/labels';
import { exportToExcel } from '@/utils/excel';
import { formatCurrency, formatDate, formatNumber, todayIso } from '@/utils/format';

const METHOD_OPTIONS = Object.entries(PAYMENT_METHOD_LABELS) as Array<[PaymentMethod, string]>;

const EXPENSE_CATEGORIES = [
  'Salaires',
  'Fournitures',
  'Entretien',
  'Transport',
  'Électricité et eau',
  'Loyer',
  'Cantine',
  'Équipement',
  'Autres',
];

interface ExpenseForm {
  label: string;
  category: string;
  amount: string;
  date: string;
  method: PaymentMethod;
  note: string;
}

const EMPTY_FORM: ExpenseForm = {
  label: '',
  category: '',
  amount: '',
  date: todayIso(),
  method: 'espece',
  note: '',
};

export function ExpensesPage() {
  const { can } = useAuth();
  const confirm = useConfirm();
  const version = useDataVersion();
  const toast = useToast();
  const canManage = can('finance.manage');

  const [rows, setRows] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [editing, setEditing] = useState<Expense | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ExpenseForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    expensesService
      .list({
        search: search || undefined,
        category: category || undefined,
        from: from || undefined,
        to: to || undefined,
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
  }, [search, category, from, to, version]);

  const totals = useMemo(
    () => ({
      count: rows.length,
      amount: rows.reduce((sum, row) => sum + row.amount, 0),
      month: rows
        .filter((row) => row.date.slice(0, 7) === todayIso().slice(0, 7))
        .reduce((sum, row) => sum + row.amount, 0),
      categories: new Set(rows.map((row) => row.category)).size,
    }),
    [rows],
  );

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, date: todayIso() });
    setModalOpen(true);
  };

  const openEdit = (row: Expense) => {
    setEditing(row);
    setForm({
      label: row.label,
      category: row.category,
      amount: String(row.amount),
      date: row.date,
      method: row.method,
      note: row.note,
    });
    setModalOpen(true);
  };

  const submit = async () => {
    if (!form.label.trim()) {
      toast.error('Le libellé est obligatoire.');
      return;
    }
    if (!form.category.trim()) {
      toast.error('La catégorie est obligatoire.');
      return;
    }
    if (!(Number(form.amount) > 0)) {
      toast.error('Le montant doit être supérieur à zéro.');
      return;
    }
    if (!form.date) {
      toast.error('La date est obligatoire.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        label: form.label.trim(),
        category: form.category.trim(),
        amount: Number(form.amount),
        date: form.date,
        method: form.method,
        methodLabel: PAYMENT_METHOD_LABELS[form.method],
        note: form.note.trim(),
      };
      if (editing) {
        await expensesService.update(editing.id, payload);
        toast.success('Dépense modifiée.');
      } else {
        await expensesService.create(payload);
        toast.success('Dépense enregistrée.');
      }
      setModalOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Enregistrement impossible.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row: Expense) => {
    const ok = await confirm({
      title: 'Supprimer la dépense ?',
      message: `« ${row.label} » — ${formatCurrency(row.amount)}. Cette suppression modifie la trésorerie.`,
      confirmLabel: 'Supprimer',
      danger: true,
    });
    if (!ok) return;
    try {
      await expensesService.remove(row.id);
      toast.success('Dépense supprimée.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Suppression impossible.');
    }
  };

  const columns: Array<Column<Expense>> = [
    { key: 'date', header: 'Date', render: (row) => formatDate(row.date) },
    {
      key: 'label',
      header: 'Dépense',
      render: (row) => (
        <div>
          <p className="font-medium text-navy-900">{row.label}</p>
          <p className="text-2xs text-slate-500">{row.category}</p>
        </div>
      ),
    },
    { key: 'method', header: 'Mode', render: (row) => row.methodLabel },
    { key: 'recordedBy', header: 'Enregistrée par', render: (row) => row.recordedBy },
    { key: 'note', header: 'Note', render: (row) => <p className="max-w-xs truncate text-2xs text-slate-500">{row.note || '—'}</p> },
    { key: 'amount', header: 'Montant', align: 'right', render: (row) => <span className="font-semibold text-rose-700">− {formatCurrency(row.amount)}</span> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" title="Modifier" disabled={!canManage} onClick={() => openEdit(row)}>
            <Pencil size={14} />
          </Button>
          <Button variant="ghost" size="icon" title="Supprimer" disabled={!canManage} onClick={() => void handleDelete(row)}>
            <Trash2 size={14} />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Dépenses"
        subtitle="Sorties de caisse de l’établissement, avec catégorie, mode de règlement et justificatif."
        actions={
          <>
            <Button
              variant="secondary"
              icon={<Download size={15} />}
              disabled={rows.length === 0}
              onClick={() =>
                exportToExcel(
                  rows.map((row) => ({
                    Date: row.date,
                    Libellé: row.label,
                    Catégorie: row.category,
                    Montant: row.amount,
                    Mode: row.methodLabel,
                    Enregistrée_par: row.recordedBy,
                    Note: row.note,
                  })),
                  'depenses-eduflow',
                  'Dépenses',
                )
              }
            >
              Exporter
            </Button>
            <Button icon={<Plus size={15} />} onClick={openCreate} disabled={!canManage}>
              Nouvelle dépense
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Dépenses de la période" value={formatCurrency(totals.amount)} icon={<Wallet size={15} />} tone="rose" />
        <StatCard label="Ce mois" value={formatCurrency(totals.month)} icon={<Wallet size={15} />} tone="amber" />
        <StatCard label="Opérations" value={formatNumber(totals.count)} icon={<Wallet size={15} />} />
        <StatCard label="Catégories utilisées" value={formatNumber(totals.categories)} icon={<Wallet size={15} />} />
      </div>

      <Card className="my-4">
        <CardBody className="grid gap-3 lg:grid-cols-[minmax(220px,1fr)_minmax(160px,0.5fr)_minmax(140px,0.4fr)_minmax(140px,0.4fr)]">
          <SearchInput value={search} onChange={setSearch} placeholder="Libellé, catégorie…" />
          <Select label="Catégorie" value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">Toutes</option>
            {EXPENSE_CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
          <Input label="Du" type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
          <Input label="Au" type="date" value={to} onChange={(event) => setTo(event.target.value)} />
        </CardBody>
      </Card>

      <Card>
        <CardBody className="p-0">
          <DataTable
            columns={columns}
            data={rows}
            rowKey={(row) => row.id}
            loading={loading}
            emptyTitle="Aucune dépense"
            emptyDescription="Enregistrez les sorties de caisse de l’établissement."
          />
        </CardBody>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Modifier la dépense' : 'Nouvelle dépense'}
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Annuler
            </Button>
            <Button loading={saving} onClick={() => void submit()}>
              Enregistrer
            </Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Libellé"
            required
            fieldClassName="sm:col-span-2"
            value={form.label}
            onChange={(event) => setForm((current) => ({ ...current, label: event.target.value }))}
            placeholder="Ex. Achat de fournitures de bureau"
          />
          <Select
            label="Catégorie"
            required
            value={form.category}
            onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}
          >
            <option value="">Sélectionner</option>
            {EXPENSE_CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
          <Input
            label="Montant (FCFA)"
            type="number"
            min={0}
            required
            value={form.amount}
            onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))}
          />
          <Input
            label="Date"
            type="date"
            required
            value={form.date}
            onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))}
          />
          <Select
            label="Mode de règlement"
            value={form.method}
            onChange={(event) => setForm((current) => ({ ...current, method: event.target.value as PaymentMethod }))}
          >
            {METHOD_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          <Textarea
            label="Note / justificatif"
            fieldClassName="sm:col-span-2"
            value={form.note}
            onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))}
          />
        </div>
      </Modal>
    </>
  );
}

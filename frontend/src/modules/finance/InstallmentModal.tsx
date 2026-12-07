import { useEffect, useMemo, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import type { AcademicYear, Student } from '@/types';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { useToast } from '@/hooks/useToast';
import { invoicesService, installmentsService, type InvoiceRowModel } from '@/services/finance.service';
import { formatCurrency, formatDate, todayIso } from '@/utils/format';

interface InstallmentModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  students: Student[];
  years: AcademicYear[];
  defaultYearId?: string;
  defaultStudentId?: string;
}

export function InstallmentModal({
  open,
  onClose,
  onSaved,
  students,
  years,
  defaultYearId,
  defaultStudentId,
}: InstallmentModalProps) {
  const toast = useToast();
  const [studentId, setStudentId] = useState('');
  const [academicYearId, setAcademicYearId] = useState('');
  const [invoices, setInvoices] = useState<InvoiceRowModel[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [count, setCount] = useState('3');
  const [firstDueDate, setFirstDueDate] = useState(todayIso());
  const [label, setLabel] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStudentId(defaultStudentId ?? '');
    setAcademicYearId(defaultYearId ?? years.find((year) => year.isActive)?.id ?? years[0]?.id ?? '');
    setCount('3');
    setFirstDueDate(todayIso());
    setLabel('');
    setNote('');
    setSelectedIds([]);
  }, [open, defaultStudentId, defaultYearId, years]);

  useEffect(() => {
    if (!open || !studentId || !academicYearId) {
      setInvoices([]);
      return;
    }
    let active = true;
    invoicesService
      .open({ studentId, academicYearId })
      .then((rows) => {
        if (!active) return;
        setInvoices(rows);
        setSelectedIds(rows.filter((row) => row.paid === 0).map((row) => row.invoice.id));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [open, studentId, academicYearId]);

  const total = useMemo(
    () =>
      invoices
        .filter((row) => selectedIds.includes(row.invoice.id))
        .reduce((sum, row) => sum + row.balance, 0),
    [invoices, selectedIds],
  );

  const submit = async () => {
    if (!studentId || !academicYearId) {
      toast.error('Sélectionnez un élève et une année.');
      return;
    }
    if (selectedIds.length === 0) {
      toast.error('Sélectionnez au moins une facture à rééchelonner.');
      return;
    }
    const tranches = Math.round(Number(count) || 0);
    if (tranches < 1 || tranches > 24) {
      toast.error('Le nombre de tranches doit être compris entre 1 et 24.');
      return;
    }
    setSaving(true);
    try {
      await installmentsService.create({
        studentId,
        academicYearId,
        invoiceIds: selectedIds,
        count: tranches,
        firstDueDate,
        label: label.trim() || undefined,
        note: note.trim(),
      });
      toast.success('Échéancier créé. Les factures initiales ont été annulées et remplacées par les tranches.');
      onSaved();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Création impossible.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nouvel échéancier"
      description="Rééchelonnez uniquement des factures non payées : elles seront annulées et remplacées par les tranches."
      size="lg"
      footer={
        <>
          <div className="mr-auto text-xs text-slate-500">
            Total à échelonner : <span className="font-semibold text-navy-900">{formatCurrency(total)}</span>
          </div>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button icon={<CalendarClock size={15} />} loading={saving} onClick={() => void submit()}>
            Créer l’échéancier
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Élève"
          required
          value={studentId}
          onChange={(event) => setStudentId(event.target.value)}
        >
          <option value="">Sélectionner un élève</option>
          {students.map((student) => (
            <option key={student.id} value={student.id}>
              {student.lastName} {student.firstName} — {student.matricule}
            </option>
          ))}
        </Select>
        <Select
          label="Année scolaire"
          required
          value={academicYearId}
          onChange={(event) => setAcademicYearId(event.target.value)}
        >
          <option value="">Sélectionner</option>
          {years.map((year) => (
            <option key={year.id} value={year.id}>
              {year.name}
            </option>
          ))}
        </Select>

        <div className="sm:col-span-2">
          <p className="mb-1.5 text-xs font-medium text-slate-600">Factures ouvertes</p>
          <div className="max-h-52 overflow-y-auto rounded-md border border-line">
            {invoices.length === 0 ? (
              <p className="p-3 text-2xs text-slate-500">
                Aucune facture ouverte pour cet élève et cette année.
              </p>
            ) : (
              invoices.map((row) => {
                const disabled = row.paid > 0;
                return (
                  <label
                    key={row.invoice.id}
                    className={`flex cursor-pointer items-start gap-2 border-b border-line/60 p-2.5 text-xs last:border-0 ${disabled ? 'opacity-50' : ''}`}
                  >
                    <input
                      type="checkbox"
                      className="mt-0.5"
                      disabled={disabled}
                      checked={selectedIds.includes(row.invoice.id)}
                      onChange={(event) =>
                        setSelectedIds((current) =>
                          event.target.checked
                            ? [...current, row.invoice.id]
                            : current.filter((id) => id !== row.invoice.id),
                        )
                      }
                    />
                    <span className="flex-1">
                      <span className="block font-medium text-navy-900">{row.invoice.label}</span>
                      <span className="block text-2xs text-slate-500">
                        Échéance {formatDate(row.invoice.dueDate)} · solde {formatCurrency(row.balance)}
                        {disabled ? ' — déjà partiellement payée, non rééchelonnable' : ''}
                      </span>
                    </span>
                  </label>
                );
              })
            )}
          </div>
        </div>

        <Input
          label="Nombre de tranches"
          type="number"
          min={1}
          max={24}
          required
          value={count}
          onChange={(event) => setCount(event.target.value)}
          hint={total > 0 && Number(count) > 0 ? `≈ ${formatCurrency(Math.floor(total / Number(count)))} par tranche` : undefined}
        />
        <Input
          label="Première échéance"
          type="date"
          required
          value={firstDueDate}
          onChange={(event) => setFirstDueDate(event.target.value)}
        />
        <Input
          label="Libellé"
          value={label}
          onChange={(event) => setLabel(event.target.value)}
          placeholder="Ex. Échéancier scolarité 2026"
        />
        <Input label="Note" value={note} onChange={(event) => setNote(event.target.value)} />
      </div>
    </Modal>
  );
}

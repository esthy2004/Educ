import { useEffect, useState } from 'react';
import { BadgePercent } from 'lucide-react';
import type { AcademicYear, Discount, FeeCategory, Student } from '@/types';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { useToast } from '@/hooks/useToast';
import { discountsService } from '@/services/finance.service';
import { formatCurrency, todayIso } from '@/utils/format';

interface DiscountModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  students: Student[];
  years: AcademicYear[];
  categories: FeeCategory[];
  defaultYearId?: string;
  defaultStudentId?: string;
}

export function DiscountModal({
  open,
  onClose,
  onSaved,
  students,
  years,
  categories,
  defaultYearId,
  defaultStudentId,
}: DiscountModalProps) {
  const toast = useToast();
  const [form, setForm] = useState({
    studentId: '',
    academicYearId: '',
    categoryId: '',
    type: 'pourcentage' as Discount['type'],
    value: '',
    reason: '',
    validFrom: todayIso(),
    validTo: '',
    applyToUnpaid: true,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({
      studentId: defaultStudentId ?? '',
      academicYearId: defaultYearId ?? years.find((year) => year.isActive)?.id ?? years[0]?.id ?? '',
      categoryId: '',
      type: 'pourcentage',
      value: '',
      reason: '',
      validFrom: todayIso(),
      validTo: '',
      applyToUnpaid: true,
    });
  }, [open, defaultStudentId, defaultYearId, years]);

  const submit = async () => {
    if (!form.studentId) {
      toast.error('Sélectionnez un élève.');
      return;
    }
    if (!form.academicYearId) {
      toast.error('Sélectionnez une année scolaire.');
      return;
    }
    if (!form.reason.trim()) {
      toast.error('Le motif est obligatoire (audit).');
      return;
    }
    const value = Math.round(Number(form.value) || 0);
    if (form.type === 'pourcentage' && (value <= 0 || value > 100)) {
      toast.error('Le pourcentage doit être compris entre 1 et 100.');
      return;
    }
    if (form.type === 'montant' && value <= 0) {
      toast.error('Le montant doit être supérieur à zéro.');
      return;
    }
    setSaving(true);
    try {
      const result = await discountsService.create({
        studentId: form.studentId,
        academicYearId: form.academicYearId,
        categoryId: form.categoryId || null,
        feeStructureId: null,
        type: form.type,
        value,
        reason: form.reason.trim(),
        validFrom: form.validFrom,
        validTo: form.validTo,
        applyToUnpaid: form.applyToUnpaid,
      });
      toast.success(
        result.invoices > 0
          ? `Réduction enregistrée. ${result.invoices} facture(s) impayée(s) régénérée(s).`
          : 'Réduction enregistrée.',
      );
      onSaved();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Enregistrement impossible.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Accorder une réduction"
      description="Réduction, bourse ou exonération tracée avec son motif et sa période de validité."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button icon={<BadgePercent size={15} />} loading={saving} onClick={() => void submit()}>
            Accorder
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Élève"
          required
          fieldClassName="sm:col-span-2"
          value={form.studentId}
          onChange={(event) => setForm((current) => ({ ...current, studentId: event.target.value }))}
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
          value={form.academicYearId}
          onChange={(event) => setForm((current) => ({ ...current, academicYearId: event.target.value }))}
        >
          <option value="">Sélectionner</option>
          {years.map((year) => (
            <option key={year.id} value={year.id}>
              {year.name}
            </option>
          ))}
        </Select>
        <Select
          label="Catégorie"
          value={form.categoryId}
          onChange={(event) => setForm((current) => ({ ...current, categoryId: event.target.value }))}
          hint="Vide = toutes les catégories"
        >
          <option value="">Toutes les catégories</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </Select>
        <Select
          label="Type"
          value={form.type}
          onChange={(event) =>
            setForm((current) => ({ ...current, type: event.target.value as Discount['type'] }))
          }
        >
          <option value="pourcentage">Pourcentage</option>
          <option value="montant">Montant fixe</option>
          <option value="bourse">Bourse</option>
          <option value="exoneration">Exonération</option>
        </Select>
        <Input
          label={form.type === 'pourcentage' ? 'Pourcentage (%)' : 'Valeur (FCFA)'}
          type="number"
          min={0}
          required
          value={form.value}
          onChange={(event) => setForm((current) => ({ ...current, value: event.target.value }))}
          hint={
            form.type === 'bourse' || form.type === 'exoneration'
              ? 'Bourse / exonération : prise en charge à 100 %'
              : form.type === 'montant' && Number(form.value) > 0
                ? formatCurrency(Number(form.value))
                : undefined
          }
          disabled={form.type === 'bourse' || form.type === 'exoneration'}
        />
        <Input
          label="Valide à partir du"
          type="date"
          value={form.validFrom}
          onChange={(event) => setForm((current) => ({ ...current, validFrom: event.target.value }))}
        />
        <Input
          label="Valide jusqu’au"
          type="date"
          value={form.validTo}
          onChange={(event) => setForm((current) => ({ ...current, validTo: event.target.value }))}
          hint="Vide = sans limite"
        />
        <Textarea
          label="Motif"
          required
          fieldClassName="sm:col-span-2"
          value={form.reason}
          onChange={(event) => setForm((current) => ({ ...current, reason: event.target.value }))}
          placeholder="Ex. Bourse d’excellence, enfant du personnel, cas social…"
        />
        <label className="flex cursor-pointer items-start gap-2 rounded-md bg-slate-50 p-3 text-xs text-slate-700 sm:col-span-2">
          <input
            type="checkbox"
            className="mt-0.5"
            checked={form.applyToUnpaid}
            onChange={(event) =>
              setForm((current) => ({ ...current, applyToUnpaid: event.target.checked }))
            }
          />
          <span>
            Annuler et régénérer immédiatement les factures impayées concernées. Les factures
            partiellement ou totalement payées ne seront pas touchées.
          </span>
        </label>
      </div>
    </Modal>
  );
}

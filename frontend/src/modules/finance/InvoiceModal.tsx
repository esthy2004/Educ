import { useEffect, useMemo, useState } from 'react';
import { FilePlus2, Plus, Trash2 } from 'lucide-react';
import type { AcademicYear, FeeCategory, Student } from '@/types';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { useToast } from '@/hooks/useToast';
import { studentsService } from '@/services/students.service';
import { academicsService } from '@/services/academics.service';
import { feeCategoriesService, invoicesService } from '@/services/finance.service';
import { formatCurrency, todayIso } from '@/utils/format';

interface InvoiceModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  studentId?: string;
  academicYearId?: string;
}

interface Line {
  label: string;
  amount: string;
}

export function InvoiceModal({ open, onClose, onSaved, studentId, academicYearId }: InvoiceModalProps) {
  const toast = useToast();
  const [students, setStudents] = useState<Student[]>([]);
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [categories, setCategories] = useState<FeeCategory[]>([]);
  const [selectedStudent, setSelectedStudent] = useState('');
  const [yearId, setYearId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [label, setLabel] = useState('');
  const [dueDate, setDueDate] = useState(todayIso());
  const [discount, setDiscount] = useState('0');
  const [lifecycle, setLifecycle] = useState<'emise' | 'brouillon'>('emise');
  const [lines, setLines] = useState<Line[]>([{ label: '', amount: '' }]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    Promise.all([
      studentsService.list({ status: 'actif' }),
      academicsService.listYears(),
      feeCategoriesService.list(),
    ]).then(([studentList, yearList, categoryList]) => {
      if (!active) return;
      setStudents(studentList.slice().sort((a, b) => a.lastName.localeCompare(b.lastName)));
      setYears(yearList);
      setCategories(categoryList);
      setSelectedStudent(studentId ?? studentList[0]?.id ?? '');
      setYearId(academicYearId ?? yearList.find((year) => year.isActive)?.id ?? yearList[0]?.id ?? '');
      setCategoryId('');
      setLabel('');
      setDueDate(todayIso());
      setDiscount('0');
      setLifecycle('emise');
      setLines([{ label: '', amount: '' }]);
    });
    return () => {
      active = false;
    };
  }, [open, studentId, academicYearId]);

  const gross = useMemo(
    () => lines.reduce((sum, line) => sum + (Number(line.amount) || 0), 0),
    [lines],
  );
  const net = Math.max(0, gross - (Number(discount) || 0));

  const handleSubmit = async () => {
    if (!selectedStudent || !yearId) {
      toast.error('Sélectionnez un élève et une année scolaire.');
      return;
    }
    if (!label.trim()) {
      toast.error('L’intitulé de la facture est obligatoire.');
      return;
    }
    const validLines = lines
      .map((line) => ({ label: line.label.trim(), amount: Math.round(Number(line.amount) || 0) }))
      .filter((line) => line.label && line.amount > 0);
    if (validLines.length === 0) {
      toast.error('Ajoutez au moins une ligne facturable.');
      return;
    }
    if (!dueDate) {
      toast.error('L’échéance est obligatoire.');
      return;
    }
    setSaving(true);
    try {
      await invoicesService.create({
        studentId: selectedStudent,
        academicYearId: yearId,
        label: label.trim(),
        lines: validLines,
        dueDate,
        categoryId: categoryId || null,
        discountAmount: Number(discount) || 0,
        lifecycle,
      });
      toast.success(lifecycle === 'brouillon' ? 'Facture enregistrée en brouillon.' : 'Facture émise.');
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
      title="Nouvelle facture individuelle"
      description="Facturez des frais supplémentaires propres à un élève."
      size="lg"
      footer={
        <>
          <div className="mr-auto text-xs text-slate-500">
            Net à payer : <span className="font-semibold text-navy-900">{formatCurrency(net)}</span>
          </div>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button icon={<FilePlus2 size={15} />} loading={saving} onClick={() => void handleSubmit()}>
            Créer la facture
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Élève"
          required
          fieldClassName="sm:col-span-2"
          value={selectedStudent}
          onChange={(event) => setSelectedStudent(event.target.value)}
        >
          <option value="">Sélectionner un élève</option>
          {students.map((student) => (
            <option key={student.id} value={student.id}>
              {student.lastName} {student.firstName} — {student.matricule}
            </option>
          ))}
        </Select>
        <Select label="Année scolaire" required value={yearId} onChange={(event) => setYearId(event.target.value)}>
          <option value="">Sélectionner</option>
          {years.map((year) => (
            <option key={year.id} value={year.id}>
              {year.name}
            </option>
          ))}
        </Select>
        <Select label="Catégorie" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
          <option value="">Sans catégorie</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </Select>
        <Input
          label="Intitulé"
          required
          fieldClassName="sm:col-span-2"
          value={label}
          onChange={(event) => setLabel(event.target.value)}
          placeholder="Ex. Frais d’examen, transport, uniforme…"
        />

        <div className="sm:col-span-2">
          <p className="mb-2 text-xs font-medium text-slate-600">Lignes de facturation</p>
          <div className="space-y-2">
            {lines.map((line, index) => (
              <div key={index} className="flex items-end gap-2">
                <Input
                  label={index === 0 ? 'Désignation' : undefined}
                  value={line.label}
                  onChange={(event) =>
                    setLines((current) =>
                      current.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, label: event.target.value } : item,
                      ),
                    )
                  }
                  fieldClassName="flex-1"
                  placeholder="Désignation"
                />
                <Input
                  label={index === 0 ? 'Montant' : undefined}
                  type="number"
                  min={0}
                  value={line.amount}
                  onChange={(event) =>
                    setLines((current) =>
                      current.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, amount: event.target.value } : item,
                      ),
                    )
                  }
                  fieldClassName="w-36"
                  placeholder="0"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Retirer la ligne"
                  disabled={lines.length === 1}
                  onClick={() => setLines((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                >
                  <Trash2 size={14} />
                </Button>
              </div>
            ))}
          </div>
          <Button
            variant="secondary"
            size="sm"
            className="mt-2"
            icon={<Plus size={13} />}
            onClick={() => setLines((current) => [...current, { label: '', amount: '' }])}
          >
            Ajouter une ligne
          </Button>
        </div>

        <Input
          label="Réduction (FCFA)"
          type="number"
          min={0}
          max={gross}
          value={discount}
          onChange={(event) => setDiscount(event.target.value)}
          hint={`Brut : ${formatCurrency(gross)}`}
        />
        <Input
          label="Échéance"
          type="date"
          required
          value={dueDate}
          onChange={(event) => setDueDate(event.target.value)}
        />
        <Select
          label="Statut initial"
          fieldClassName="sm:col-span-2"
          value={lifecycle}
          onChange={(event) => setLifecycle(event.target.value as 'emise' | 'brouillon')}
        >
          <option value="emise">Émise immédiatement</option>
          <option value="brouillon">Brouillon</option>
        </Select>
      </div>
    </Modal>
  );
}

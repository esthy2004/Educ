import { useEffect, useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import type { AcademicYear, SchoolClass, Student } from '@/types';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Input';
import { useToast } from '@/hooks/useToast';
import { reEnrollStudent } from '@/services/students.service';

interface ReEnrollModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  student: Student;
  years: AcademicYear[];
  classes: SchoolClass[];
}

export function ReEnrollModal({ open, onClose, onSaved, student, years, classes }: ReEnrollModalProps) {
  const toast = useToast();
  const [academicYearId, setAcademicYearId] = useState('');
  const [classId, setClassId] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setAcademicYearId(years.find((year) => year.isActive)?.id ?? years[0]?.id ?? '');
    setClassId(student.classId ?? '');
  }, [open, years, student.classId]);

  const submit = async () => {
    if (!academicYearId) {
      toast.error('Sélectionnez l’année de réinscription.');
      return;
    }
    setSaving(true);
    try {
      const result = await reEnrollStudent(student.id, {
        academicYearId,
        classId: classId || null,
      });
      toast.success(
        `Réinscription enregistrée. ${result.invoices} facture(s) générée(s), ${result.fees} tarif(s) appliqué(s).`,
      );
      onSaved();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Réinscription impossible.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Réinscrire l’élève"
      description="La réinscription applique automatiquement les tarifs de la nouvelle année et génère les factures correspondantes."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button icon={<CalendarPlus size={15} />} loading={saving} onClick={() => void submit()}>
            Réinscrire
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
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
        <Select label="Classe" value={classId} onChange={(event) => setClassId(event.target.value)}>
          <option value="">Conserver / non affecté</option>
          {classes.map((schoolClass) => (
            <option key={schoolClass.id} value={schoolClass.id}>
              {schoolClass.name}
            </option>
          ))}
        </Select>
      </div>
      <p className="mt-3 rounded-md bg-emerald-50 p-2.5 text-2xs leading-relaxed text-emerald-800">
        La réinscription est idempotente : les factures déjà générées pour cette année ne seront pas
        dupliquées.
      </p>
    </Modal>
  );
}

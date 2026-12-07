import { useEffect, useState } from 'react';
import { Tag } from 'lucide-react';
import type { FeeCategory, FeePeriodicity } from '@/types';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { useToast } from '@/hooks/useToast';
import { FINANCE_PERIODICITY_OPTIONS } from '@/config/labels';
import { feeCategoriesService } from '@/services/finance.service';

interface CategoryModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  editing?: FeeCategory | null;
}

export function CategoryModal({ open, onClose, onSaved, editing }: CategoryModalProps) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [periodicity, setPeriodicity] = useState<FeePeriodicity>('unique');
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(editing?.name ?? '');
    setDescription(editing?.description ?? '');
    setPeriodicity(editing?.defaultPeriodicity ?? 'unique');
    setActive(editing?.active ?? true);
  }, [open, editing]);

  const submit = async () => {
    if (!name.trim()) {
      toast.error('Le nom de la catégorie est obligatoire.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await feeCategoriesService.update(editing.id, {
          name: name.trim(),
          description: description.trim(),
          defaultPeriodicity: periodicity,
          active,
        });
        toast.success('Catégorie modifiée.');
      } else {
        await feeCategoriesService.create({
          name: name.trim(),
          description: description.trim(),
          defaultPeriodicity: periodicity,
        });
        toast.success('Catégorie créée.');
      }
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
      title={editing ? 'Modifier la catégorie' : 'Nouvelle catégorie de frais'}
      description="Les catégories structurent la facturation et les rapports (scolarité, cantine, transport…)."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button icon={<Tag size={15} />} loading={saving} onClick={() => void submit()}>
            Enregistrer
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Nom"
          required
          fieldClassName="sm:col-span-2"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Ex. Scolarité, cantine, transport"
        />
        <Select
          label="Périodicité par défaut"
          value={periodicity}
          onChange={(event) => setPeriodicity(event.target.value as FeePeriodicity)}
        >
          {FINANCE_PERIODICITY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
        {editing ? (
          <Select label="Statut" value={active ? 'actif' : 'inactif'} onChange={(event) => setActive(event.target.value === 'actif')}>
            <option value="actif">Active</option>
            <option value="inactif">Inactive</option>
          </Select>
        ) : null}
        <Textarea
          label="Description"
          fieldClassName="sm:col-span-2"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </div>
    </Modal>
  );
}

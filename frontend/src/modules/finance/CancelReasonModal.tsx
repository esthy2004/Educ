import { useEffect, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Input';

interface CancelReasonModalProps {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void> | void;
}

/** Motif obligatoire pour toute annulation financière (paiement, facture, échéancier). */
export function CancelReasonModal({
  open,
  title,
  description,
  confirmLabel = 'Confirmer l’annulation',
  onClose,
  onConfirm,
}: CancelReasonModalProps) {
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setReason('');
  }, [open]);

  const submit = async () => {
    if (!reason.trim()) return;
    setSaving(true);
    try {
      await onConfirm(reason.trim());
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Retour
          </Button>
          <Button variant="danger" loading={saving} disabled={!reason.trim()} onClick={() => void submit()}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <Textarea
        label="Motif de l’annulation"
        required
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        placeholder="Expliquez la raison : l’opération restera enregistrée dans le journal financier."
      />
      <p className="mt-3 rounded-md bg-amber-50 p-2.5 text-2xs leading-relaxed text-amber-800">
        Aucune donnée financière n’est supprimée : l’opération est conservée et signalée comme annulée.
      </p>
    </Modal>
  );
}

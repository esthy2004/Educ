import { useEffect, useState } from 'react';
import type { SchoolSettings } from '@/types';
import { settingsService } from '@/services/settings.service';

/** Charge les paramètres de l'établissement nécessaires aux documents imprimés. */
export function useSchoolSettings(): SchoolSettings | null {
  const [settings, setSettings] = useState<SchoolSettings | null>(null);
  useEffect(() => {
    let active = true;
    settingsService
      .getPublic()
      .then((value) => {
        if (active) setSettings(value);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);
  return settings;
}

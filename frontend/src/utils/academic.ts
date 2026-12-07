import type { AcademicYear } from '@/types';

export interface SchoolYearRange {
  name: string;
  startDate: string;
  endDate: string;
}

function isoDate(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Année scolaire en cours : rentrée en septembre, fin en juin. */
export function currentSchoolYearRange(reference: Date = new Date()): SchoolYearRange {
  const startYear = reference.getMonth() >= 7 ? reference.getFullYear() : reference.getFullYear() - 1;
  return {
    name: `${startYear}-${startYear + 1}`,
    startDate: `${startYear}-09-01`,
    endDate: `${startYear + 1}-06-30`,
  };
}

export function isAcademicYearInProgress(year: AcademicYear, reference: Date = new Date()): boolean {
  const today = isoDate(reference);
  return year.startDate <= today && today <= year.endDate;
}

/**
 * Année à sélectionner par défaut : celle qui couvre la date du jour, sinon
 * l'année marquée active, sinon la première de la liste.
 */
export function findCurrentAcademicYear<T extends AcademicYear>(
  years: T[],
  reference: Date = new Date(),
): T | null {
  if (years.length === 0) return null;
  return (
    years.find((year) => isAcademicYearInProgress(year, reference)) ??
    years.find((year) => year.isActive) ??
    years[0]
  );
}

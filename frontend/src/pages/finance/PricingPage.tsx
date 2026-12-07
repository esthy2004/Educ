import { useEffect, useMemo, useState } from 'react';
import { Layers, Pencil, Plus, Trash2, UserRound } from 'lucide-react';
import type {
  AcademicYear,
  FeeCategory,
  FeeStructure,
  Level,
  SchoolClass,
  Student,
  StudentFee,
} from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Input';
import { SearchInput } from '@/components/ui/SearchInput';
import { StatCard } from '@/components/ui/StatCard';
import { Tabs } from '@/components/ui/Tabs';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { useAuth } from '@/hooks/useAuth';
import { useConfirm } from '@/hooks/useConfirm';
import { useDataVersion } from '@/hooks/useDataVersion';
import { useToast } from '@/hooks/useToast';
import { academicsService } from '@/services/academics.service';
import { studentsService } from '@/services/students.service';
import {
  feeCategoriesService,
  feesService,
  studentFeesService,
} from '@/services/finance.service';
import { FEE_PERIODICITY_LABELS } from '@/config/labels';
import { formatCurrency, formatDate, formatNumber } from '@/utils/format';
import { FeeModal } from '@/modules/finance/FeeModal';
import { CategoryModal } from '@/modules/finance/CategoryModal';

export function PricingPage() {
  const { can } = useAuth();
  const confirm = useConfirm();
  const toast = useToast();
  const version = useDataVersion();
  const canManage = can('finance.manage');

  const [tab, setTab] = useState<'standard' | 'individual' | 'categories'>('standard');
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [categories, setCategories] = useState<FeeCategory[]>([]);
  const [levels, setLevels] = useState<Level[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [fees, setFees] = useState<FeeStructure[]>([]);
  const [studentFees, setStudentFees] = useState<StudentFee[]>([]);
  const [loading, setLoading] = useState(true);
  const [yearId, setYearId] = useState('');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState<{
    kind: 'standard' | 'individual';
    editing: FeeStructure | StudentFee | null;
  } | null>(null);
  const [categoryModal, setCategoryModal] = useState<{ editing: FeeCategory | null } | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      academicsService.listYears(),
      academicsService.overview(),
      feeCategoriesService.list(true),
      studentsService.list(),
    ]).then(([yearList, academic, categoryList, studentList]) => {
      if (!active) return;
      setYears(yearList);
      setLevels(academic.levels);
      setClasses(academic.classes);
      setCategories(categoryList);
      setStudents(studentList);
      setYearId((current) => current || yearList.find((year) => year.isActive)?.id || yearList[0]?.id || '');
    });
    return () => {
      active = false;
    };
  }, [version]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      feesService.list({ academicYearId: yearId || undefined }),
      studentFeesService.list({ academicYearId: yearId || undefined }),
    ])
      .then(([feeList, studentFeeList]) => {
        if (!active) return;
        setFees(feeList);
        setStudentFees(studentFeeList);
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

  const categoryName = (id: string | null) =>
    categories.find((category) => category.id === id)?.name ?? 'Sans catégorie';
  const levelName = (id: string | null) => levels.find((level) => level.id === id)?.name ?? 'Tous niveaux';
  const className = (id: string | null) => classes.find((item) => item.id === id)?.name ?? 'Toutes classes';
  const studentName = (id: string) => {
    const student = students.find((item) => item.id === id);
    return student ? `${student.lastName} ${student.firstName}` : 'Élève supprimé';
  };
  const studentMatricule = (id: string) => students.find((item) => item.id === id)?.matricule ?? '—';

  const filteredFees = useMemo(
    () =>
      fees.filter((fee) =>
        search
          ? `${fee.label} ${categoryName(fee.categoryId)}`.toLowerCase().includes(search.toLowerCase())
          : true,
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fees, search, categories],
  );

  const filteredStudentFees = useMemo(
    () =>
      studentFees.filter((fee) =>
        search
          ? `${studentName(fee.studentId)} ${studentMatricule(fee.studentId)} ${fee.label}`
              .toLowerCase()
              .includes(search.toLowerCase())
          : true,
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [studentFees, search, students],
  );

  const filteredCategories = useMemo(
    () =>
      categories.filter((category) =>
        search
          ? `${category.name} ${category.description ?? ''}`
              .toLowerCase()
              .includes(search.toLowerCase())
          : true,
      ),
    [categories, search],
  );

  const standardTotal = useMemo(
    () => fees.filter((fee) => fee.active).reduce((sum, fee) => sum + fee.amount, 0),
    [fees],
  );
  const individualTotal = useMemo(
    () => studentFees.reduce((sum, fee) => sum + fee.amount, 0),
    [studentFees],
  );

  const handleDeleteFee = async (fee: FeeStructure) => {
    const ok = await confirm({
      title: 'Supprimer ce tarif ?',
      message: `« ${fee.label} » ne sera plus appliqué aux prochaines générations. Les factures déjà émises restent intactes.`,
      confirmLabel: 'Supprimer',
      danger: true,
    });
    if (!ok) return;
    try {
      await feesService.remove(fee.id);
      toast.success('Tarif supprimé.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Suppression impossible.');
    }
  };

  const handleDeleteStudentFee = async (fee: StudentFee) => {
    const ok = await confirm({
      title: 'Supprimer ce tarif individuel ?',
      message: `« ${fee.label} » — ${studentName(fee.studentId)}. Les factures déjà émises restent conservées.`,
      confirmLabel: 'Supprimer',
      danger: true,
    });
    if (!ok) return;
    try {
      await studentFeesService.remove(fee.id);
      toast.success('Tarif individuel supprimé.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Suppression impossible.');
    }
  };

  const handleDeleteCategory = async (category: FeeCategory) => {
    const ok = await confirm({
      title: 'Supprimer cette catégorie ?',
      message: `« ${category.name} » sera retirée du référentiel. Une catégorie utilisée par un tarif doit plutôt être désactivée.`,
      confirmLabel: 'Supprimer',
      danger: true,
    });
    if (!ok) return;
    try {
      await feeCategoriesService.remove(category.id);
      toast.success('Catégorie supprimée.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Suppression impossible.');
    }
  };

  const standardColumns: Array<Column<FeeStructure>> = [
    {
      key: 'label',
      header: 'Tarif',
      render: (fee) => (
        <div>
          <p className="font-medium text-navy-900">{fee.label}</p>
          <p className="text-2xs text-slate-500">{categoryName(fee.categoryId)}</p>
        </div>
      ),
    },
    { key: 'scope', header: 'Portée', render: (fee) => `${levelName(fee.levelId)} · ${className(fee.classId)}` },
    { key: 'amount', header: 'Montant', align: 'right', render: (fee) => <span className="font-semibold text-navy-900">{formatCurrency(fee.amount)}</span> },
    { key: 'periodicity', header: 'Périodicité', render: (fee) => FEE_PERIODICITY_LABELS[fee.periodicity] ?? fee.periodicity },
    { key: 'installments', header: 'Échéances', align: 'center', render: (fee) => formatNumber(fee.installments) },
    { key: 'firstDueDate', header: '1re échéance', render: (fee) => formatDate(fee.firstDueDate) },
    {
      key: 'active',
      header: 'Statut',
      render: (fee) => <Badge tone={fee.active ? 'success' : 'neutral'}>{fee.active ? 'Actif' : 'Inactif'}</Badge>,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (fee) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" title="Modifier" disabled={!canManage} onClick={() => setModal({ kind: 'standard', editing: fee })}>
            <Pencil size={14} />
          </Button>
          <Button variant="ghost" size="icon" title="Supprimer" disabled={!canManage} onClick={() => void handleDeleteFee(fee)}>
            <Trash2 size={14} />
          </Button>
        </div>
      ),
    },
  ];

  const studentColumns: Array<Column<StudentFee>> = [
    {
      key: 'student',
      header: 'Élève',
      render: (fee) => (
        <div>
          <p className="font-medium text-navy-900">{studentName(fee.studentId)}</p>
          <p className="text-2xs text-slate-500">{studentMatricule(fee.studentId)}</p>
        </div>
      ),
    },
    {
      key: 'label',
      header: 'Tarif',
      render: (fee) => (
        <div>
          <p className="text-[13px] text-slate-700">{fee.label}</p>
          <p className="text-2xs text-slate-500">{categoryName(fee.categoryId)}</p>
        </div>
      ),
    },
    { key: 'amount', header: 'Montant', align: 'right', render: (fee) => <span className="font-semibold text-navy-900">{formatCurrency(fee.amount)}</span> },
    { key: 'periodicity', header: 'Périodicité', render: (fee) => FEE_PERIODICITY_LABELS[fee.periodicity] ?? fee.periodicity },
    { key: 'installments', header: 'Échéances', align: 'center', render: (fee) => formatNumber(fee.installments) },
    { key: 'firstDueDate', header: '1re échéance', render: (fee) => formatDate(fee.firstDueDate) },
    { key: 'mandatory', header: 'Obligatoire', render: (fee) => (fee.mandatory ? <Badge tone="info">Oui</Badge> : 'Non') },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (fee) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" title="Modifier" disabled={!canManage} onClick={() => setModal({ kind: 'individual', editing: fee })}>
            <Pencil size={14} />
          </Button>
          <Button variant="ghost" size="icon" title="Supprimer" disabled={!canManage} onClick={() => void handleDeleteStudentFee(fee)}>
            <Trash2 size={14} />
          </Button>
        </div>
      ),
    },
  ];

  const categoryColumns: Array<Column<FeeCategory>> = [
    {
      key: 'name',
      header: 'Catégorie',
      render: (category) => (
        <div>
          <p className="font-medium text-navy-900">{category.name}</p>
          {category.description ? (
            <p className="text-2xs text-slate-500">{category.description}</p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'periodicity',
      header: 'Périodicité par défaut',
      render: (category) => FEE_PERIODICITY_LABELS[category.defaultPeriodicity] ?? category.defaultPeriodicity,
    },
    {
      key: 'usage',
      header: 'Tarifs associés',
      align: 'center',
      render: (category) => formatNumber(fees.filter((fee) => fee.categoryId === category.id).length),
    },
    {
      key: 'active',
      header: 'Statut',
      render: (category) => (
        <Badge tone={category.active ? 'success' : 'neutral'}>
          {category.active ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (category) => (
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="icon"
            title="Modifier"
            disabled={!canManage}
            onClick={() => setCategoryModal({ editing: category })}
          >
            <Pencil size={14} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title="Supprimer"
            disabled={!canManage}
            onClick={() => void handleDeleteCategory(category)}
          >
            <Trash2 size={14} />
          </Button>
        </div>
      ),
    },
  ];

  const headerLabel =
    tab === 'standard' ? 'Nouveau tarif' : tab === 'individual' ? 'Tarif individuel' : 'Nouvelle catégorie';

  return (
    <>
      <PageHeader
        title="Tarification"
        subtitle="Tarifs standards par niveau/classe et tarifs individuels par élève. Les modifications ne touchent jamais les factures déjà payées."
        actions={
          <Button
            icon={<Plus size={15} />}
            disabled={!canManage}
            onClick={() =>
              tab === 'categories'
                ? setCategoryModal({ editing: null })
                : setModal({ kind: tab, editing: null })
            }
          >
            {headerLabel}
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Tarifs standards actifs" value={formatNumber(fees.filter((fee) => fee.active).length)} icon={<Layers size={15} />} />
        <StatCard label="Somme des tarifs actifs" value={formatCurrency(standardTotal)} icon={<Layers size={15} />} tone="royal" />
        <StatCard label="Tarifs individuels" value={formatNumber(studentFees.length)} icon={<UserRound size={15} />} tone="violet" />
        <StatCard label="Somme des tarifs individuels" value={formatCurrency(individualTotal)} icon={<UserRound size={15} />} tone="emerald" />
      </div>

      <Tabs
        className="mt-4"
        value={tab}
        onChange={(key) => setTab(key as 'standard' | 'individual' | 'categories')}
        items={[
          { key: 'standard', label: 'Tarifs standards', count: fees.length },
          { key: 'individual', label: 'Tarifs individuels', count: studentFees.length },
          { key: 'categories', label: 'Catégories', count: categories.length },
        ]}
      />

      <Card className="mb-4 mt-3">
        <CardBody className="grid gap-3 sm:grid-cols-[minmax(220px,1fr)_minmax(180px,0.5fr)]">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={tab === 'categories' ? 'Rechercher une catégorie…' : 'Rechercher un tarif, un élève…'}
          />
          {tab === 'categories' ? (
            <div className="flex items-end text-xs text-slate-500">
              {formatNumber(categories.filter((category) => category.active).length)} catégorie(s) active(s) sur{' '}
              {formatNumber(categories.length)}. Les catégories inactives ne sont plus proposées lors de la création d’un tarif.
            </div>
          ) : (
            <Select label="Année scolaire" value={yearId} onChange={(event) => setYearId(event.target.value)}>
              <option value="all">Toutes les années</option>
              {years.map((year) => (
                <option key={year.id} value={year.id}>
                  {year.name}
                </option>
              ))}
            </Select>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardBody className="p-0">
          {tab === 'standard' ? (
            <DataTable
              columns={standardColumns}
              data={filteredFees}
              rowKey={(fee) => fee.id}
              loading={loading}
              emptyTitle="Aucun tarif standard"
              emptyDescription="Créez la grille tarifaire de l’établissement pour générer les factures."
            />
          ) : tab === 'individual' ? (
            <DataTable
              columns={studentColumns}
              data={filteredStudentFees}
              rowKey={(fee) => fee.id}
              loading={loading}
              emptyTitle="Aucun tarif individuel"
              emptyDescription="Ajoutez des frais propres à un élève (transport, uniforme, examen…)."
            />
          ) : (
            <DataTable
              columns={categoryColumns}
              data={filteredCategories}
              rowKey={(category) => category.id}
              loading={loading}
              emptyTitle="Aucune catégorie de frais"
              emptyDescription="Créez les catégories (scolarité, cantine, transport…) avant de définir les tarifs."
            />
          )}
        </CardBody>
      </Card>

      {categoryModal ? (
        <CategoryModal
          open
          editing={categoryModal.editing}
          onClose={() => setCategoryModal(null)}
          onSaved={() => setCategoryModal(null)}
        />
      ) : null}

      {modal ? (
        <FeeModal
          open
          kind={modal.kind}
          editing={modal.editing}
          onClose={() => setModal(null)}
          onSaved={() => setModal(null)}
          years={years}
          categories={categories}
          levels={levels}
          classes={classes}
          students={students}
          defaultYearId={yearId === 'all' ? undefined : yearId}
        />
      ) : null}
    </>
  );
}

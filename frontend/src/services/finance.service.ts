import type {
  ComputedInvoiceStatus,
  Discount,
  Expense,
  FeeCategory,
  FeeStructure,
  FinancialActivity,
  InstallmentPlan,
  Invoice,
  Payment,
  PaymentAllocation,
  PaymentMethod,
  Reminder,
  StudentFee,
} from '@/types';
import { apiMutate, apiRequest, queryString } from '@/services/api';

export interface FinanceQuery {
  search?: string;
  academicYearId?: string;
  termId?: string;
  month?: string;
  classId?: string;
  levelId?: string;
  categoryId?: string;
  from?: string;
  to?: string;
  status?: string;
  studentId?: string;
  method?: string;
  category?: string;
  includeCancelled?: string;
}

export interface InvoiceRowModel {
  invoice: Invoice;
  studentName: string;
  matricule: string;
  className: string;
  levelId: string | null;
  paid: number;
  balance: number;
  status: ComputedInvoiceStatus;
  overdue: boolean;
}

export interface PaymentRowModel extends Payment {
  studentName: string;
  matricule: string;
  className: string;
  invoiceLabel: string;
  allocationsDetailed: Array<{ invoiceId: string; label: string; amount: number }>;
}

export interface StudentAccount {
  studentId: string;
  academicYearId: string | null;
  studentName: string;
  matricule: string;
  className: string;
  yearName: string;
  summary: {
    invoiced: number;
    discounts: number;
    paid: number;
    balance: number;
    overdue: number;
    nextDueDate: string | null;
    recoveryRate: number;
  };
  invoices: InvoiceRowModel[];
  payments: PaymentRowModel[];
  receipts: PaymentRowModel[];
  discounts: Discount[];
  plans: InstallmentPlan[];
  installments: Array<{
    id: string;
    planId: string;
    planLabel: string;
    number: number;
    label: string;
    amount: number;
    dueDate: string;
    invoiceId: string;
    paid: number;
    balance: number;
    status: ComputedInvoiceStatus;
  }>;
  activities: FinancialActivity[];
}

export interface FinanceOverview {
  totals: {
    invoiced: number;
    discounts: number;
    paid: number;
    outstanding: number;
    overdue: number;
    recoveryRate: number;
    todayIncome: number;
    monthIncome: number;
    expenses: number;
    balance: number;
    invoiceCount: number;
    studentCount: number;
    receiptCount: number;
  };
  series: Array<{ key: string; label: string; recettes: number; depenses: number; solde: number }>;
  statusSplit: Array<{ status: ComputedInvoiceStatus; count: number; amount: number; balance: number }>;
  byCategory: Array<{ id: string; name: string; invoiced: number; paid: number; balance: number }>;
  byClass: Array<{ id: string; name: string; invoiced: number; paid: number; balance: number; rate: number }>;
  byMethod: Array<{ name: string; value: number }>;
  recentPayments: PaymentRowModel[];
  recentActivities: FinancialActivity[];
  expensesByCategory: Array<{ name: string; value: number }>;
  scope: {
    academicYearId: string | null;
    academicYearName: string;
    from: string;
    to: string;
    termId: string | null;
    month: string | null;
    classId: string | null;
    levelId: string | null;
    categoryId: string | null;
  };
}

export interface DebtRow extends InvoiceRowModel {
  daysLate: number;
  parentName: string;
  parentPhone: string;
  parentEmail: string;
}

export interface DebtResponse {
  rows: DebtRow[];
  total: number;
  overdueTotal: number;
  studentCount: number;
  buckets: Array<{ key: string; label: string; min: number; max: number; amount: number; count: number }>;
  reminders: Reminder[];
}

export interface InstallmentPlanRow extends Omit<InstallmentPlan, 'installments'> {
  studentName: string;
  paid: number;
  balance: number;
  installments: Array<{
    id: string;
    planId: string;
    studentId: string;
    academicYearId: string;
    number: number;
    label: string;
    amount: number;
    dueDate: string;
    invoiceId: string;
    paid: number;
    balance: number;
    status: ComputedInvoiceStatus;
  }>;
}

export interface CashSummary {
  todayIn: number;
  todayOut: number;
  totalIn: number;
  totalOut: number;
  balance: number;
  byMethod: Record<PaymentMethod, number>;
  recentPayments: PaymentRowModel[];
  recentExpenses: Expense[];
  outstanding: number;
}

export type FeeInput = Omit<FeeStructure, 'id' | 'createdAt'>;
export type ExpenseInput = Omit<Expense, 'id' | 'recordedBy' | 'methodLabel'>;
export type DiscountInput = Omit<Discount, 'id' | 'amount' | 'grantedBy' | 'createdAt'> & {
  applyToUnpaid?: boolean;
};
export type StudentFeeInput = Omit<
  StudentFee,
  'id' | 'studentId' | 'academicYearId' | 'createdAt' | 'updatedAt' | 'updatedBy'
>;

export interface PaymentInput {
  studentId: string;
  amount: number;
  method: PaymentMethod;
  methodLabel?: string;
  date: string;
  note: string;
  invoiceId?: string;
  allocations?: PaymentAllocation[];
}

export interface InvoiceInput {
  studentId: string;
  academicYearId: string;
  label: string;
  lines: Array<{ label: string; amount: number }>;
  dueDate: string;
  categoryId?: string | null;
  discountAmount?: number;
  lifecycle?: 'brouillon' | 'emise';
}

function query(params: FinanceQuery = {}): string {
  return queryString({ ...params });
}

// ---------------------------------------------------------------------------
// Tableau de bord et rapports
// ---------------------------------------------------------------------------

export const financeOverviewService = {
  overview: (params: FinanceQuery = {}) => apiRequest<FinanceOverview>(`/finance/dashboard${query(params)}`),
  reports: (params: FinanceQuery = {}) => apiRequest<FinanceOverview>(`/finance/reports${query(params)}`),
};

// ---------------------------------------------------------------------------
// Catégories
// ---------------------------------------------------------------------------

export const feeCategoriesService = {
  list: (includeInactive = false) =>
    apiRequest<FeeCategory[]>(`/finance/categories${queryString({ all: includeInactive ? 1 : undefined })}`),
  create: (input: { name: string; description?: string; defaultPeriodicity?: FeeCategory['defaultPeriodicity'] }) =>
    apiMutate<FeeCategory>('/finance/categories', { method: 'POST', body: JSON.stringify(input) }),
  update: (id: string, input: Partial<FeeCategory>) =>
    apiMutate<FeeCategory>(`/finance/categories/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    }),
  remove: async (id: string) => {
    await apiMutate<void>(`/finance/categories/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};

// ---------------------------------------------------------------------------
// Tarifs standards
// ---------------------------------------------------------------------------

export const feesService = {
  list: (filters: FinanceQuery = {}) => apiRequest<FeeStructure[]>(`/finance/fees${query(filters)}`),
  create: (input: FeeInput) =>
    apiMutate<FeeStructure>('/finance/fees', { method: 'POST', body: JSON.stringify(input) }),
  update: (id: string, input: Partial<FeeInput> & { applyToUnpaid?: boolean }) =>
    apiMutate<FeeStructure>(`/finance/fees/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    }),
  remove: async (id: string) => {
    await apiMutate<void>(`/finance/fees/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
  generateInvoices: (academicYearId: string) =>
    apiMutate<{ students: number; fees: number; invoices: number }>('/finance/generate', {
      method: 'POST',
      body: JSON.stringify({ academicYearId }),
    }),
};

// ---------------------------------------------------------------------------
// Tarification individuelle
// ---------------------------------------------------------------------------

export const studentFeesService = {
  list: (filters: FinanceQuery = {}) =>
    apiRequest<StudentFee[]>(`/finance/student-fees${query(filters)}`),
  create: (
    input: StudentFeeInput & { studentId: string; academicYearId: string; generate?: boolean },
  ) =>
    apiMutate<{ fee: StudentFee; invoices: number }>('/finance/student-fees', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  update: (id: string, input: Partial<StudentFeeInput> & { applyToUnpaid?: boolean }) =>
    apiMutate<{ fee: StudentFee; invoices: number }>(
      `/finance/student-fees/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(input) },
    ),
  remove: async (id: string) => {
    await apiMutate<void>(`/finance/student-fees/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};

// ---------------------------------------------------------------------------
// Factures
// ---------------------------------------------------------------------------

export const invoicesService = {
  list: (filters: FinanceQuery = {}) => apiRequest<InvoiceRowModel[]>(`/finance/invoices${query(filters)}`),
  open: (filters: FinanceQuery = {}) =>
    apiRequest<InvoiceRowModel[]>(`/finance/invoices/open${query(filters)}`),
  get: (id: string) =>
    apiRequest<InvoiceRowModel & { payments: PaymentRowModel[] }>(
      `/finance/invoices/${encodeURIComponent(id)}`,
    ),
  create: (input: InvoiceInput) =>
    apiMutate<InvoiceRowModel>('/finance/invoices', { method: 'POST', body: JSON.stringify(input) }),
  issue: (id: string) =>
    apiMutate<InvoiceRowModel>(`/finance/invoices/${encodeURIComponent(id)}/issue`, { method: 'PUT' }),
  cancel: (id: string, reason: string) =>
    apiMutate<InvoiceRowModel>(`/finance/invoices/${encodeURIComponent(id)}/cancel`, {
      method: 'PUT',
      body: JSON.stringify({ reason }),
    }),
};

// ---------------------------------------------------------------------------
// Paiements et reçus
// ---------------------------------------------------------------------------

export const paymentsService = {
  list: (filters: FinanceQuery = {}) => apiRequest<PaymentRowModel[]>(`/finance/payments${query(filters)}`),
  find: (id: string) => apiRequest<PaymentRowModel>(`/finance/payments/${encodeURIComponent(id)}`),
  record: (input: PaymentInput) =>
    apiMutate<PaymentRowModel>('/finance/payments', { method: 'POST', body: JSON.stringify(input) }),
  cancel: (id: string, reason: string) =>
    apiMutate<PaymentRowModel>(`/finance/payments/${encodeURIComponent(id)}/cancel`, {
      method: 'PUT',
      body: JSON.stringify({ reason }),
    }),
};

export const receiptsService = {
  list: (filters: FinanceQuery = {}) => apiRequest<PaymentRowModel[]>(`/finance/receipts${query(filters)}`),
  get: (paymentId: string) =>
    apiRequest<{
      payment: PaymentRowModel;
      student: Record<string, unknown> | null;
      yearName: string;
      school: Record<string, unknown>;
      allocations: Array<{ invoiceId: string; label: string; amount: number }>;
    }>(`/finance/receipts/${encodeURIComponent(paymentId)}`),
};

// ---------------------------------------------------------------------------
// Dettes et relances
// ---------------------------------------------------------------------------

export const debtsService = {
  list: (filters: FinanceQuery = {}) => apiRequest<DebtResponse>(`/finance/debts${query(filters)}`),
};

export const remindersService = {
  list: (filters: FinanceQuery = {}) => apiRequest<Reminder[]>(`/finance/reminders${query(filters)}`),
  create: (input: {
    studentId: string;
    invoiceIds: string[];
    channel: Reminder['channel'];
    message: string;
    date?: string;
  }) => apiMutate<Reminder>('/finance/reminders', { method: 'POST', body: JSON.stringify(input) }),
};

// ---------------------------------------------------------------------------
// Échéanciers
// ---------------------------------------------------------------------------

export const installmentsService = {
  list: (filters: FinanceQuery = {}) =>
    apiRequest<{
      plans: InstallmentPlanRow[];
      studentCount: number;
      planIds: string[];
    }>(`/finance/installments${query(filters)}`),
  create: (input: {
    studentId: string;
    academicYearId: string;
    invoiceIds?: string[];
    count: number;
    firstDueDate: string;
    label?: string;
    note?: string;
  }) =>
    apiMutate<InstallmentPlan>('/finance/installments', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  cancel: (id: string, reason: string) =>
    apiMutate<InstallmentPlan>(`/finance/installments/${encodeURIComponent(id)}/cancel`, {
      method: 'PUT',
      body: JSON.stringify({ reason }),
    }),
};

// ---------------------------------------------------------------------------
// Réductions et bourses
// ---------------------------------------------------------------------------

export const discountsService = {
  list: (filters: FinanceQuery = {}) =>
    apiRequest<Discount[]>(`/finance/discounts${query(filters)}`),
  create: (input: DiscountInput) =>
    apiMutate<{ discount: Discount; invoices: number }>('/finance/discounts', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  remove: async (id: string) => {
    await apiMutate<void>(`/finance/discounts/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};

// ---------------------------------------------------------------------------
// Compte élève et journal
// ---------------------------------------------------------------------------

export const studentAccountService = {
  get: (studentId: string, academicYearId?: string) =>
    apiRequest<StudentAccount>(
      `/finance/students/${encodeURIComponent(studentId)}/account${queryString({ academicYearId })}`,
    ),
};

export const financeActivitiesService = {
  list: (filters: FinanceQuery & { type?: string; limit?: number } = {}) =>
    apiRequest<FinancialActivity[]>(`/finance/activities${queryString({ ...filters })}`),
};

// ---------------------------------------------------------------------------
// Dépenses
// ---------------------------------------------------------------------------

export const expensesService = {
  list: (filters: FinanceQuery = {}) => apiRequest<Expense[]>(`/finance/expenses${query(filters)}`),
  create: async (input: ExpenseInput & { methodLabel?: string }) => {
    await apiMutate<Expense>('/finance/expenses', { method: 'POST', body: JSON.stringify(input) });
  },
  update: async (id: string, input: Partial<ExpenseInput> & { methodLabel?: string }) => {
    await apiMutate<Expense>(`/finance/expenses/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  },
  remove: async (id: string) => {
    await apiMutate<void>(`/finance/expenses/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};

// ---------------------------------------------------------------------------
// Caisse
// ---------------------------------------------------------------------------

export async function cashSummary(academicYearId?: string): Promise<CashSummary> {
  return apiRequest<CashSummary>(`/finance/cash-summary${queryString({ academicYearId })}`);
}

/** Compatibilité : ancien type de ligne utilisé par la fiche élève. */
export type InvoiceRow = InvoiceRowModel;
export type PaymentRow = PaymentRowModel;

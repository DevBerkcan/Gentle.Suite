import type {
  CustomerDetail,
  EstimateDetail,
  EstimateListItem,
  SaveEstimateRequest,
  DuplicateCheckResult,
  CustomerListItem,
  CustomerNote,
  CustomerSubscription,
  ExpenseDetail,
  ExpenseListItem,
  EligibleSubscriptionQuote,
  GdprExport,
  InvoiceDetail,
  InvoiceListItem,
  NumberRange,
  PagedResult,
  ProjectBoardTask,
  ProjectDetail,
  ProjectListItem,
  QuoteDetail,
  QuoteLine,
  QuoteListItem,
  QuoteVersion,
  QuoteTemplate,
  ServiceCategory,
  TeamMember,
  UserAccount,
  MandateSetupInfo,
  MandateSetupIbanRequest,
  MandateReconcileSummary,
  PaymentMonitoring,
  SubscriptionInvoice,
  RescheduleCollectionRequest,
  SetCollectionDayRequest,
} from "@/types/api";
import type { DashboardOverview } from "@/types/dashboard";
import type { EInvoiceImportResult, EInvoiceView, SmallBusinessLimit } from "@/types/einvoice";
import {
  CUSTOMER_STATUS,
  EXPENSE_STATUS,
  INVOICE_STATUS,
  INVOICE_TYPE,
  LEGAL_DOCUMENT_TYPE,
  NOTE_TYPE,
  PROJECT_STATUS,
  PROJECT_BOARD_TASK_STATUS,
  QUOTE_LINE_TYPE,
  QUOTE_STATUS,
  SIGNATURE_STATUS,
  SUBSCRIPTION_STATUS,
  TAX_MODE,
} from "@/types/enums";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export async function apiFetch<T>(path: string, opts?: RequestInit): Promise<T> {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  const res = await fetch(`${API}/api${path}`, {
    ...opts,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...opts?.headers },
  });
  if (res.status === 401 && typeof window !== "undefined") { localStorage.removeItem("token"); window.location.href = "/login"; }
  if (!res.ok) {
    const raw = await res.text();
    let parsed: any = null;
    try {
      parsed = JSON.parse(raw);
    } catch {
      // keep raw fallback for non-JSON responses
    }
    const message = parsed?.error || parsed?.message || raw || `HTTP ${res.status}`;
    throw new Error(message);
  }
  if (res.status === 204) return {} as T;
  return res.json();
}

/** Fehler mit HTTP-Status (z. B. 404 für unbekannte Links auf öffentlichen Seiten). */
export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); this.name = "ApiError"; }
}

/** Öffentliche Endpunkte (ohne Login): kein Token, keine Weiterleitung auf /login, Status bleibt erhalten. */
async function publicFetch<T>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${API}/api${path}`, { ...opts, cache: "no-store", headers: { "Content-Type": "application/json", ...opts?.headers } });
  if (!res.ok) {
    const raw = await res.text();
    let message = raw;
    try { const p = JSON.parse(raw); message = p?.error || p?.message || p?.title || raw; } catch { /* raw */ }
    throw new ApiError(message || `HTTP ${res.status}`, res.status);
  }
  if (res.status === 204) return {} as T;
  return res.json();
}

async function uploadAvatarTo(path: string, file: File): Promise<UserAccount> {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  const fd = new FormData(); fd.append("file", file);
  const res = await fetch(`${API}/api${path}`, { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: fd });
  if (!res.ok) {
    const raw = await res.text();
    let msg = raw;
    try { const p = JSON.parse(raw); msg = p?.error || p?.message || p?.title || raw; } catch { /* raw */ }
    throw new Error(msg || `HTTP ${res.status}`);
  }
  return res.json();
}

function enumValue<T extends readonly string[]>(value: any, map: T) {
  return typeof value === "number" ? (map[value] || String(value)) : value;
}

function normalizePaged<T>(data: PagedResult<any>, normalizeItem: (item: any) => T): PagedResult<T> {
  if (!data || !Array.isArray(data.items)) return data;
  return { ...data, items: data.items.map(normalizeItem) };
}

function normalizeCustomer(item: any) {
  if (!item) return item;
  return { ...item, status: enumValue(item.status, CUSTOMER_STATUS) };
}

function normalizeNote(item: any) {
  if (!item) return item;
  return { ...item, type: enumValue(item.type, NOTE_TYPE) };
}

function normalizeQuoteLine(line: any) {
  if (!line) return line;
  return { ...line, lineType: enumValue(line.lineType, QUOTE_LINE_TYPE), discountPercent: Number(line.discountPercent || 0) };
}

function normalizeLegalText(item: any) {
  if (!item) return item;
  return { ...item, type: enumValue(item.type, LEGAL_DOCUMENT_TYPE) };
}

function normalizeQuote(item: any) {
  if (!item) return item;
  return {
    ...item,
    status: enumValue(item.status, QUOTE_STATUS),
    signatureStatus: enumValue(item.signatureStatus, SIGNATURE_STATUS),
    taxMode: enumValue(item.taxMode, TAX_MODE),
    lines: Array.isArray(item.lines) ? item.lines.map(normalizeQuoteLine) : item.lines,
    legalTextBlockOptions: Array.isArray(item.legalTextBlockOptions) ? item.legalTextBlockOptions.map(normalizeLegalText) : item.legalTextBlockOptions,
  };
}

function normalizeQuoteVersion(item: any) {
  if (!item) return item;
  return {
    ...item,
    status: enumValue(item.status, QUOTE_STATUS),
  };
}

function normalizeQuoteTemplate(template: any) {
  if (!template) return template;
  return {
    ...template,
    lines: Array.isArray(template.lines)
      ? template.lines.map((l: any) => ({ ...l, lineType: enumValue(l.lineType, QUOTE_LINE_TYPE) }))
      : template.lines,
  };
}

function normalizeInvoice(item: any) {
  if (!item) return item;
  return {
    ...item,
    status: enumValue(item.status, INVOICE_STATUS),
    type: enumValue(item.type, INVOICE_TYPE),
    taxMode: enumValue(item.taxMode, TAX_MODE),
  };
}

function normalizeExpense(item: any) {
  if (!item) return item;
  return { ...item, status: enumValue(item.status, EXPENSE_STATUS) };
}

function normalizeProject(item: any) {
  if (!item) return item;
  return { ...item, status: enumValue(item.status, PROJECT_STATUS) };
}

function normalizeProjectBoardTask(item: any) {
  if (!item) return item;
  return { ...item, status: enumValue(item.status, PROJECT_BOARD_TASK_STATUS) };
}

function normalizeSubscription(item: any) {
  if (!item) return item;
  return { ...item, status: enumValue(item.status, SUBSCRIPTION_STATUS) };
}

function normalizeServiceCategory(cat: any) {
  if (!cat) return cat;
  return {
    ...cat,
    items: Array.isArray(cat.items)
      ? cat.items.map((i: any) => ({ ...i, defaultLineType: enumValue(i.defaultLineType, QUOTE_LINE_TYPE) }))
      : cat.items,
  };
}

export const api = {
  login: (data: any) => apiFetch<any>("/auth/login", { method: "POST", body: JSON.stringify(data) }),
  // Dashboard
  kpis: () => apiFetch<any>("/dashboard/kpis"),
  dashboardOverview: (signal?: AbortSignal) => apiFetch<DashboardOverview>("/dashboard/overview", { signal, cache: "no-store" }),
  finance: () => apiFetch<any>("/dashboard/finance"),
  // Customers
  customers: (params = "") => apiFetch<PagedResult<CustomerListItem>>(`/customers?${params}`).then((d) => normalizePaged(d, normalizeCustomer)),
  customer: (id: string) => apiFetch<CustomerDetail>(`/customers/${id}`).then(normalizeCustomer),
  createCustomer: (data: any) => apiFetch<CustomerDetail>("/customers", { method: "POST", body: JSON.stringify(data) }).then(normalizeCustomer),
  updateCustomer: (id: string, data: any) => apiFetch<CustomerDetail>(`/customers/${id}`, { method: "PUT", body: JSON.stringify(data) }).then(normalizeCustomer),
  checkCustomerDuplicate: (data: any) => apiFetch<DuplicateCheckResult>("/customers/check-duplicate", { method: "POST", body: JSON.stringify(data) }),
  markPrivacyNoticeSent: (id: string, data: { version: string }) => apiFetch<any>(`/customers/${id}/privacy-notice-sent`, { method: "POST", body: JSON.stringify(data) }),
  deleteCustomer: (id: string) => apiFetch<any>(`/customers/${id}`, { method: "DELETE" }),
  setCustomerReminderStop: (id: string, reminderStop: boolean) => apiFetch<any>(`/customers/${id}/reminder-stop`, { method: "PUT", body: JSON.stringify({ reminderStop }) }),
  gdprExportCustomer: (id: string) => apiFetch<GdprExport>(`/customers/${id}/gdpr-export`, { method: "POST" }),
  gdprEraseCustomer: (id: string, reason?: string) => apiFetch<any>(`/customers/${id}/gdpr-erase`, { method: "POST", body: JSON.stringify({ reason: reason || null }) }),
  addContact: (id: string, data: any) => apiFetch<any>(`/customers/${id}/contacts`, { method: "POST", body: JSON.stringify(data) }),
  updateContact: (id: string, contactId: string, data: any) => apiFetch<any>(`/customers/${id}/contacts/${contactId}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteContact: (id: string, contactId: string) => apiFetch<any>(`/customers/${id}/contacts/${contactId}`, { method: "DELETE" }),
  addLocation: (id: string, data: any) => apiFetch<any>(`/customers/${id}/locations`, { method: "POST", body: JSON.stringify(data) }),
  updateLocation: (id: string, locId: string, data: any) => apiFetch<any>(`/customers/${id}/locations/${locId}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteLocation: (id: string, locId: string) => apiFetch<any>(`/customers/${id}/locations/${locId}`, { method: "DELETE" }),
  // Notes
  notes: (cid: string) => apiFetch<CustomerNote[]>(`/customers/${cid}/notes`).then((list) => Array.isArray(list) ? list.map(normalizeNote) : list),
  createNote: (cid: string, data: any) => apiFetch<CustomerNote>(`/customers/${cid}/notes`, { method: "POST", body: JSON.stringify(data) }).then(normalizeNote),
  updateNote: (cid: string, nid: string, data: any) => apiFetch<CustomerNote>(`/customers/${cid}/notes/${nid}`, { method: "PUT", body: JSON.stringify(data) }).then(normalizeNote),
  deleteNote: (cid: string, nid: string) => apiFetch<any>(`/customers/${cid}/notes/${nid}`, { method: "DELETE" }),
  // Onboarding
  onboarding: (cid: string) => apiFetch<any>(`/onboarding/customer/${cid}`),
  startCustomerOnboarding: (cid: string, templateId?: string) => apiFetch<any>(`/onboarding/start/${cid}${templateId ? `?templateId=${templateId}` : ""}`, { method: "POST" }),
  onboardingByProject: (projectId: string) => apiFetch<any>(`/onboarding/project/${projectId}`),
  startProjectOnboarding: (projectId: string, templateId: string) =>
    apiFetch<any>(`/onboarding/start/project/${projectId}?templateId=${templateId}`, { method: "POST" }),
  onboardingTemplates: () => apiFetch<any>("/onboarding/templates"),
  onboardingTemplate: (id: string) => apiFetch<any>(`/onboarding/templates/${id}`),
  createOnboardingTemplate: (data: any) => apiFetch<any>("/onboarding/templates", { method: "POST", body: JSON.stringify(data) }),
  updateOnboardingTemplate: (id: string, data: any) => apiFetch<any>(`/onboarding/templates/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteOnboardingTemplate: (id: string) => apiFetch<any>(`/onboarding/templates/${id}`, { method: "DELETE" }),
  updateTask: (tid: string, data: any) => apiFetch<any>(`/onboarding/tasks/${tid}/status`, { method: "PUT", body: JSON.stringify(data) }),
  updateStepStatus: (stepId: string, data: any) => apiFetch<any>(`/onboarding/steps/${stepId}/status`, { method: "PUT", body: JSON.stringify(data) }),
  // Quotes
  quotes: (params = "") => apiFetch<PagedResult<QuoteListItem>>(`/quotes?${params}`).then((d) => normalizePaged(d, normalizeQuote)),
  quote: (id: string) => apiFetch<QuoteDetail>(`/quotes/${id}`).then(normalizeQuote),
  createQuote: (data: any) => apiFetch<QuoteDetail>("/quotes", { method: "POST", body: JSON.stringify(data) }).then(normalizeQuote),
  updateQuoteLines: (id: string, data: any) => apiFetch<QuoteDetail>(`/quotes/${id}/lines`, { method: "PUT", body: JSON.stringify(data) }).then(normalizeQuote),
  sendQuote: (id: string, data: any) => apiFetch<any>(`/quotes/${id}/send`, { method: "POST", body: JSON.stringify(data) }),
  deactivateQuote: (id: string) => apiFetch<QuoteDetail>(`/quotes/${id}/deactivate`, { method: "POST" }).then(normalizeQuote),
  markQuoteAsOrdered: (id: string) => apiFetch<QuoteDetail>(`/quotes/${id}/order`, { method: "POST" }).then(normalizeQuote),
  convertQuoteToInvoice: (id: string) => apiFetch<InvoiceDetail>(`/quotes/${id}/convert-to-invoice`, { method: "POST" }).then(normalizeInvoice),
  transferQuotePaymentPlan: (id: string) => apiFetch<QuoteDetail>(`/quotes/${id}/transfer-payment-plan`, { method: "POST" }).then(normalizeQuote),
  updateQuote: (id: string, data: any) => apiFetch<QuoteDetail>(`/quotes/${id}`, { method: "PUT", body: JSON.stringify(data) }).then(normalizeQuote),
  deleteQuote: (id: string) => apiFetch<any>(`/quotes/${id}`, { method: "DELETE" }),
  duplicateQuote: (id: string) => apiFetch<QuoteDetail>(`/quotes/${id}/duplicate`, { method: "POST" }).then(normalizeQuote),
  createQuoteVersion: (id: string) => apiFetch<QuoteDetail>(`/quotes/${id}/new-version`, { method: "POST" }).then(normalizeQuote),
  quoteVersions: (id: string) => apiFetch<QuoteVersion[]>(`/quotes/${id}/versions`).then((list) => Array.isArray(list) ? list.map(normalizeQuoteVersion) : list),
  quoteTemplates: () => apiFetch<QuoteTemplate[]>("/quotes/templates").then((list) => Array.isArray(list) ? list.map(normalizeQuoteTemplate) : list),
  createQuoteTemplate: (data: any) => apiFetch<QuoteTemplate>("/quotes/templates", { method: "POST", body: JSON.stringify(data) }).then(normalizeQuoteTemplate),
  updateQuoteTemplate: (id: string, data: any) => apiFetch<QuoteTemplate>(`/quotes/templates/${id}`, { method: "PUT", body: JSON.stringify(data) }).then(normalizeQuoteTemplate),
  deleteQuoteTemplate: (id: string) => apiFetch<any>(`/quotes/templates/${id}`, { method: "DELETE" }),
  quotePdf: (id: string) => `${API}/api/quotes/${id}/pdf`,
  quotePdfBlob: async (id: string) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    const res = await fetch(`${API}/api/quotes/${id}/pdf`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!res.ok) throw new Error(await res.text());
    return res.blob();
  },
  invoicePdfBlob: async (id: string) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    const res = await fetch(`${API}/api/invoices/${id}/pdf`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!res.ok) throw new Error(await res.text());
    return res.blob();
  },
  // Approval (public)
  approval: (token: string) => apiFetch<QuoteDetail>(`/approval/${token}`).then(normalizeQuote),
  processApproval: (token: string, data: any) => apiFetch<any>(`/approval/${token}`, { method: "POST", body: JSON.stringify(data) }),
  approvalPdfBlob: async (token: string) => {
  const res = await fetch(`${API}/api/approval/${token}/pdf`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
  },
  // Invoices
  invoices: (params = "") => apiFetch<PagedResult<InvoiceListItem>>(`/invoices?${params}`).then((d) => normalizePaged(d, normalizeInvoice)),
  invoice: (id: string) => apiFetch<InvoiceDetail>(`/invoices/${id}`).then(normalizeInvoice),
  createInvoice: (data: any) => apiFetch<InvoiceDetail>("/invoices", { method: "POST", body: JSON.stringify(data) }).then(normalizeInvoice),
  updateInvoice: (id: string, data: any) => apiFetch<InvoiceDetail>(`/invoices/${id}`, { method: "PUT", body: JSON.stringify(data) }).then(normalizeInvoice),
  finalizeInvoice: (id: string, data: any) => apiFetch<InvoiceDetail>(`/invoices/${id}/finalize`, { method: "POST", body: JSON.stringify(data) }).then(normalizeInvoice),
  recordPayment: (id: string, data: any) => apiFetch<InvoiceDetail>(`/invoices/${id}/payment`, { method: "POST", body: JSON.stringify(data) }).then(normalizeInvoice),
  cancelInvoice: (id: string, data: any) => apiFetch<InvoiceDetail>(`/invoices/${id}/cancel`, { method: "POST", body: JSON.stringify(data) }).then(normalizeInvoice),
  sendInvoice: (id: string) => apiFetch<any>(`/invoices/${id}/send`, { method: "POST" }),
  invoicePdf: (id: string) => `${API}/api/invoices/${id}/pdf`,
  invoiceXml: async (id: string) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    const res = await fetch(`${API}/api/invoices/${id}/xrechnung`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!res.ok) throw new Error(await res.text());
    return res.blob();
  },
  // Expenses
  expenses: (params = "") => apiFetch<PagedResult<ExpenseListItem>>(`/expenses?${params}`).then((d) => normalizePaged(d, normalizeExpense)),
  expense: (id: string) => apiFetch<ExpenseDetail>(`/expenses/${id}`).then(normalizeExpense),
createExpense: (data: any) => {
  const payload = {
    ...data,
    expenseCategoryId: data.expenseCategoryId || null,
    recurringNextDate: data.recurringNextDate || null,
    recurringInterval: data.isRecurring ? data.recurringInterval : null,
  };
  return apiFetch<any>("/expenses", { method: "POST", body: JSON.stringify(payload) });
},

updateExpense: (id: string, data: any) => {
  const payload = {
    ...data,
    expenseCategoryId: data.expenseCategoryId || null,
    recurringNextDate: data.recurringNextDate || null,
    recurringInterval: data.isRecurring ? data.recurringInterval : null,
  };
  return apiFetch<any>(`/expenses/${id}`, { method: "PUT", body: JSON.stringify(payload) });
},
  deleteExpense: (id: string) => apiFetch<any>(`/expenses/${id}`, { method: "DELETE" }),
  bookExpense: (id: string) => apiFetch<any>(`/expenses/${id}/book`, { method: "POST" }),
  expenseCategories: () => apiFetch<any>("/expenses/categories"),
  createExpenseCategory: (data: any) => apiFetch<any>("/expenses/categories", { method: "POST", body: JSON.stringify(data) }),
  updateExpenseCategory: (id: string, data: any) => apiFetch<any>(`/expenses/categories/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteExpenseCategory: (id: string) => apiFetch<any>(`/expenses/categories/${id}`, { method: "DELETE" }),
  uploadReceipt: async (id: string, file: File) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    const fd = new FormData(); fd.append("file", file);
    const res = await fetch(`${API}/api/expenses/${id}/receipt`, { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: fd });
    if (!res.ok) throw new Error(await res.text());
  },
  receiptUrl: (id: string) => `${API}/api/expenses/${id}/receipt`,
  /** Eingangs-E-Rechnung (XML oder ZUGFeRD-PDF) → Ausgaben-Entwurf; force = trotz Dublette importieren. */
  importEInvoice: async (file: File, force = false): Promise<EInvoiceImportResult> => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    const fd = new FormData(); fd.append("file", file);
    const res = await fetch(`${API}/api/expenses/import-einvoice${force ? "?force=true" : ""}`, { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: fd });
    if (!res.ok) { const raw = await res.text(); let msg = raw; try { const p = JSON.parse(raw); msg = p?.error || p?.message || raw; } catch {} throw new Error(msg || `HTTP ${res.status}`); }
    return res.json();
  },
  /** Lesbare Sicht einer als Beleg gespeicherten E-Rechnung; null, wenn der Beleg keine E-Rechnung ist. */
  expenseEInvoice: async (id: string): Promise<EInvoiceView | null> => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    const res = await fetch(`${API}/api/expenses/${id}/einvoice`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },
  smallBusinessLimit: () => apiFetch<SmallBusinessLimit>("/dashboard/small-business"),
  downloadReceipt: async (id: string): Promise<Blob> => {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  const res = await fetch(`${API}/api/expenses/${id}/receipt`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
},

  // Subscriptions
  plans: () => apiFetch<any>("/subscriptions/plans"),
  customerSubs: (cid: string) => apiFetch<CustomerSubscription[]>(`/subscriptions/customer/${cid}`).then((list) => Array.isArray(list) ? list.map(normalizeSubscription) : list),
  eligibleSubscriptionQuotes: (cid: string) => apiFetch<EligibleSubscriptionQuote[]>(`/subscriptions/eligible-quotes/${cid}`),
  createSub: (data: any) => apiFetch<CustomerSubscription>("/subscriptions", { method: "POST", body: JSON.stringify(data) }).then(normalizeSubscription),
  // Services
  services: () => apiFetch<ServiceCategory[]>("/servicecatalog").then((list) => Array.isArray(list) ? list.map(normalizeServiceCategory) : list),
  deleteServiceCategory: (id: string) => apiFetch<any>(`/servicecatalog/categories/${id}`, { method: "DELETE" }),
createServiceCategory: (data: any) =>
  apiFetch<any>("/servicecatalog/categories", {
    method: "POST",
    body: JSON.stringify({
      name: data.name,
      description: data.description ?? null,
      sortOrder: data.sortOrder ?? 0,
    }),
  }).then(normalizeServiceCategory),

updateServiceCategory: (id: string, data: any) =>
  apiFetch<any>(`/servicecatalog/categories/${id}`, {
    method: "PUT",
    body: JSON.stringify({
      name: data.name,
      description: data.description ?? null,
      sortOrder: data.sortOrder ?? 0,
    }),
  }).then(normalizeServiceCategory),

createServiceItem: (data: any) =>
  apiFetch<any>("/servicecatalog/items", {
    method: "POST",
    body: JSON.stringify({
      categoryId: data.categoryId,
      name: data.name,
      description: data.description ?? null,
      shortCode: data.shortCode ?? null,
      defaultPrice: data.defaultPrice ?? null,
      defaultLineType:
        typeof data.defaultLineType === "string"
          ? QUOTE_LINE_TYPE.indexOf(data.defaultLineType)
          : data.defaultLineType ?? 0,
      sortOrder: data.sortOrder ?? 0,
    }),
  }),

updateServiceItem: (id: string, data: any) =>
  apiFetch<any>(`/servicecatalog/items/${id}`, {
    method: "PUT",
    body: JSON.stringify({
      name: data.name,
      description: data.description ?? null,
      shortCode: data.shortCode ?? null,
      defaultPrice: data.defaultPrice ?? null,
      defaultLineType:
        typeof data.defaultLineType === "string"
          ? QUOTE_LINE_TYPE.indexOf(data.defaultLineType)
          : data.defaultLineType ?? 0,
      sortOrder: data.sortOrder ?? 0,
    }),
  }),


deleteServiceItem: (id: string) =>
  apiFetch<any>(`/servicecatalog/items/${id}`, { method: "DELETE" }),
  // Activity
  activity: (cid: string) => apiFetch<any>(`/activity/customer/${cid}`),
  // Settings
  settings: () => apiFetch<any>("/settings"),
  updateSettings: (data: any) => apiFetch<any>("/settings", { method: "PUT", body: JSON.stringify(data) }),
  numberRanges: (year?: number) => apiFetch<NumberRange[]>(`/settings/number-ranges${year ? `?year=${year}` : ""}`),
  updateNumberRange: (data: NumberRange) => apiFetch<NumberRange>("/settings/number-ranges", { method: "PUT", body: JSON.stringify(data) }),
  importCustomersCsv: async (file: File) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    const fd = new FormData(); fd.append("file", file);
    const res = await fetch(`${API}/api/customers/import-csv`, { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: fd });
    if (!res.ok) throw new Error(await res.text()); return res.json();
  },
  uploadLogo: async (file: File) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    const fd = new FormData(); fd.append("file", file);
    const res = await fetch(`${API}/api/settings/logo`, { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: fd });
    if (!res.ok) throw new Error(await res.text()); return res.json();
  },
  // Projects
  projects: (params = "") => apiFetch<PagedResult<ProjectListItem>>(`/projects?${params}`).then((d) => normalizePaged(d, normalizeProject)),
  project: (id: string) => apiFetch<ProjectDetail>(`/projects/${id}`).then(normalizeProject),
  createProject: (data: any) => apiFetch<ProjectDetail>("/projects", { method: "POST", body: JSON.stringify(data) }).then(normalizeProject),
  updateProject: (id: string, data: any) => apiFetch<ProjectDetail>(`/projects/${id}`, { method: "PUT", body: JSON.stringify(data) }).then(normalizeProject),
  deleteProject: (id: string) => apiFetch<any>(`/projects/${id}`, { method: "DELETE" }),
  addMilestone: (id: string, data: any) => apiFetch<any>(`/projects/${id}/milestones`, { method: "POST", body: JSON.stringify(data) }),
  updateMilestone: (id: string, data: any) => apiFetch<any>(`/projects/milestones/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteMilestone: (id: string) => apiFetch<any>(`/projects/milestones/${id}`, { method: "DELETE" }),
  addComment: (id: string, data: any) => apiFetch<any>(`/projects/${id}/comments`, { method: "POST", body: JSON.stringify(data) }),
  boardTasks: (id: string) => apiFetch<ProjectBoardTask[]>(`/projects/${id}/board/tasks`).then((list) => Array.isArray(list) ? list.map(normalizeProjectBoardTask) : list),
  createBoardTask: (id: string, data: any) => apiFetch<ProjectBoardTask>(`/projects/${id}/board/tasks`, { method: "POST", body: JSON.stringify(data) }).then(normalizeProjectBoardTask),
  updateBoardTask: (id: string, taskId: string, data: any) => apiFetch<ProjectBoardTask>(`/projects/${id}/board/tasks/${taskId}`, { method: "PUT", body: JSON.stringify(data) }).then(normalizeProjectBoardTask),
  moveBoardTask: (id: string, taskId: string, data: any) => apiFetch<ProjectBoardTask>(`/projects/${id}/board/tasks/${taskId}/move`, { method: "PUT", body: JSON.stringify(data) }).then(normalizeProjectBoardTask),
  deleteBoardTask: (id: string, taskId: string) => apiFetch<any>(`/projects/${id}/board/tasks/${taskId}`, { method: "DELETE" }),
  projectMembers: (id: string) => apiFetch<TeamMember[]>(`/projects/${id}/members`),
  addProjectMember: (id: string, teamMemberId: string) => apiFetch<any>(`/projects/${id}/members/${teamMemberId}`, { method: "POST" }),
  removeProjectMember: (id: string, teamMemberId: string) => apiFetch<any>(`/projects/${id}/members/${teamMemberId}`, { method: "DELETE" }),
  // Subscriptions (all)
  allSubs: () => apiFetch<CustomerSubscription[]>("/subscriptions").then((list) => Array.isArray(list) ? list.map(normalizeSubscription) : list),
  updateSubStatus: (id: string, data: any) => apiFetch<any>(`/subscriptions/${id}/status`, { method: "PUT", body: JSON.stringify(data) }),
  confirmSub: (id: string) => apiFetch<any>(`/subscriptions/${id}/confirm`, { method: "POST" }),
  startMollieMandate: (id: string) => apiFetch<{ checkoutUrl: string; paymentId: string; status: string }>(`/subscriptions/${id}/mollie/mandate`, { method: "POST" }),
  sendMollieMandateEmail: (id: string) => apiFetch<{ sent: boolean; recipient?: string | null; sentAt?: string | null; status: string; error?: string | null }>(`/subscriptions/${id}/mollie/mandate/email`, { method: "POST" }),
  mollieMandateStatus: (subscriptionId: string) => apiFetch<{ status: string; failureMessage?: string | null }>(`/mollie/mandate-status/${subscriptionId}`),
  subscriptionInvoices: (id: string) => apiFetch<any>(`/subscriptions/${id}/invoices`),
  createPlan: (data: any) => apiFetch<any>("/subscriptions/plans", { method: "POST", body: JSON.stringify(data) }),
  updatePlan: (id: string, data: any) => apiFetch<any>(`/subscriptions/plans/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deletePlan: (id: string) => apiFetch<any>(`/subscriptions/plans/${id}`, { method: "DELETE" }),
  triggerSubscriptionInvoices: () => apiFetch<void>("/system/trigger-subscription-invoices", { method: "POST" }),
  billSubscriptionNow: (id: string) => apiFetch<CustomerSubscription>(`/subscriptions/${id}/bill-now`, { method: "POST" }).then(normalizeSubscription),
  createManualInstallmentPlan: (data: any) => apiFetch<CustomerSubscription>("/subscriptions/manual-installment-plan", { method: "POST", body: JSON.stringify(data) }).then(normalizeSubscription),
  billingCalendar: (days = 90) => apiFetch<any>(`/subscriptions/billing-calendar?days=${days}`),
  // Mollie-Überarbeitung (docs/mollie-api-contract.md)
  subscriptionInvoiceList: (id: string) => apiFetch<SubscriptionInvoice[]>(`/subscriptions/${id}/invoices`).then((list) => Array.isArray(list) ? list : []),
  rescheduleCollection: (invoiceId: string, data: RescheduleCollectionRequest) => apiFetch<SubscriptionInvoice>(`/invoices/${invoiceId}/collection-date`, { method: "POST", body: JSON.stringify(data) }),
  setSubscriptionExternalContract: (id: string, reference: string | null) => apiFetch<CustomerSubscription>(`/subscriptions/${id}/external-contract`, { method: "PUT", body: JSON.stringify({ reference }) }).then(normalizeSubscription),
  setSubscriptionPaymentMethod: (id: string, paymentMethod: "Mollie" | "Transfer") => apiFetch<CustomerSubscription>(`/subscriptions/${id}/payment-method`, { method: "PUT", body: JSON.stringify({ paymentMethod }) }).then(normalizeSubscription),
  setSubscriptionCollectionDay: (id: string, data: SetCollectionDayRequest) => apiFetch<CustomerSubscription>(`/subscriptions/${id}/collection-day`, { method: "PUT", body: JSON.stringify(data) }).then(normalizeSubscription),
  checkSubscriptionMandate: (id: string) => apiFetch<CustomerSubscription>(`/subscriptions/${id}/mandate/check`, { method: "POST" }).then(normalizeSubscription),
  paymentMonitoring: (signal?: AbortSignal) => apiFetch<PaymentMonitoring>("/monitoring/payments", { signal, cache: "no-store" }),
  reconcileMandates: () => apiFetch<MandateReconcileSummary>("/monitoring/reconcile-mandates", { method: "POST" }),
  // Mandats-Einrichtung (öffentlich, Token-Link)
  mandateSetup: (token: string) => publicFetch<MandateSetupInfo>(`/public/mandate-setup/${encodeURIComponent(token)}`),
  mandateSetupIban: (token: string, data: MandateSetupIbanRequest) => publicFetch<{ status: string }>(`/public/mandate-setup/${encodeURIComponent(token)}/iban`, { method: "POST", body: JSON.stringify(data) }),
  mandateSetupCheckout: (token: string) => publicFetch<{ checkoutUrl: string }>(`/public/mandate-setup/${encodeURIComponent(token)}/checkout`, { method: "POST" }),
  triggerBankSync: () => apiFetch<void>("/system/trigger-bank-sync", { method: "POST" }),
  // Integrations (PayPal + GoCardless / Fyrst)
  integrationSettings: () => apiFetch<any>("/integrations"),
  updatePayPal: (data: any) => apiFetch<void>("/integrations/paypal", { method: "PUT", body: JSON.stringify(data) }),
  disconnectPayPal: () => apiFetch<void>("/integrations/paypal", { method: "DELETE" }),
  setupBank: (data: any) => apiFetch<any>("/integrations/bank/setup", { method: "POST", body: JSON.stringify(data) }),
  confirmBank: (data: any) => apiFetch<void>("/integrations/bank/confirm", { method: "POST", body: JSON.stringify(data) }),
  disconnectBank: () => apiFetch<void>("/integrations/bank", { method: "DELETE" }),
  syncIntegrations: () => apiFetch<void>("/integrations/sync", { method: "POST" }),
  createCustomerQuick: (data: { email: string; companyName?: string }) => apiFetch<any>("/customers/quick", { method: "POST", body: JSON.stringify(data) }),
  getIntake: (token: string) => fetch(`${API}/api/intake/${token}`).then(r => r.ok ? r.json() : Promise.reject()),
  submitIntake: (token: string, data: any) => fetch(`${API}/api/intake/${token}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }).then(r => { if (!r.ok) throw new Error("Fehler beim Speichern der Daten."); }),
  resendIntake: (id: string) => apiFetch<void>(`/customers/${id}/resend-intake`, { method: "POST" }),
  sendCustomerEmail: (id: string, data: any) => apiFetch<void>(`/customers/${id}/send-email`, { method: "POST", body: JSON.stringify(data) }),
  // Time Tracking
  timeEntries: (params = "") => apiFetch<any>(`/timetracking?${params}`),
  createTimeEntry: (data: any) => apiFetch<any>("/timetracking", { method: "POST", body: JSON.stringify(data) }),
  updateTimeEntry: (id: string, data: any) => apiFetch<any>(`/timetracking/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteTimeEntry: (id: string) => apiFetch<any>(`/timetracking/${id}`, { method: "DELETE" }),
  timeSummary: (from: string, to: string, projectId?: string) => apiFetch<any>(`/timetracking/summary?from=${from}&to=${to}${projectId ? `&projectId=${projectId}` : ""}`),
  createInvoiceFromTimeEntries: (data: any) => apiFetch<any>("/invoices/from-time-entries", { method: "POST", body: JSON.stringify(data) }),
  recentActivity: (limit = 10) => apiFetch<any[]>(`/activity/recent?limit=${limit}`),
  /** query: fertiger Querystring ohne "?" (status, customerId, kind). */
  exportInvoicesCsv: (query?: string) => `${API}/api/invoices/export.csv${query ? `?${query}` : ""}`,
  exportCustomersCsv: (status?: string) => `${API}/api/customers/export.csv${status ? `?status=${status}` : ""}`,
  bulkFinalizeInvoices: (ids: string[]) => Promise.all(ids.map(id => apiFetch<any>(`/invoices/${id}/finalize`, { method: "POST", body: JSON.stringify({ sendEmail: false }) }))),
  bulkSendInvoices: (ids: string[]) => Promise.all(ids.map(id => apiFetch<any>(`/invoices/${id}/send`, { method: "POST" }))),
  forgotPassword: (email: string) => fetch(`${API}/api/auth/forgot-password`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) }),
  resetPassword: (data: any) => fetch(`${API}/api/auth/reset-password`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }),
  // VAT / DATEV
  vatReport: (year: number, month: number) => apiFetch<any>(`/vat/report?year=${year}&month=${month}`),
  vatSubmit: (year: number, month: number) => apiFetch<any>(`/vat/submit?year=${year}&month=${month}`, { method: "POST" }),
  vatDatevUrl: (year: number, month: number) => `${API}/api/vat/datev?year=${year}&month=${month}`,
  vatElsterXml: async (year: number, month: number) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    const res = await fetch(`${API}/api/vat/elster-xml?year=${year}&month=${month}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!res.ok) throw new Error(await res.text());
    return res.blob();
  },
  // Export / Steuerbereich
  exportYearStats: (year: number) => apiFetch<any>(`/export/year/stats?year=${year}`),
  exportYearZip: async (year: number, invoices: boolean, expenses: boolean) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    const res = await fetch(`${API}/api/export/year?year=${year}&includeInvoices=${invoices}&includeExpenses=${expenses}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });
    if (!res.ok) throw new Error(await res.text());
    return res.blob();
  },
  // Users
  users: () => apiFetch<any>("/users"),
  createUser: (data: any) => apiFetch<any>("/users", { method: "POST", body: JSON.stringify(data) }),
  updateUser: (id: string, data: any) => apiFetch<any>(`/users/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteUser: (id: string) => apiFetch<any>(`/users/${id}`, { method: "DELETE" }),
  resetUserPassword: (id: string, data: any) => apiFetch<any>(`/users/${id}/reset-password`, { method: "POST", body: JSON.stringify(data) }),
  // Profilbilder (jpg/png/webp, max. 2 MB)
  profile: () => apiFetch<UserAccount>("/profile"),
  uploadMyAvatar: (file: File) => uploadAvatarTo("/profile/avatar", file),
  removeMyAvatar: () => apiFetch<UserAccount>("/profile/avatar", { method: "DELETE" }),
  uploadUserAvatar: (id: string, file: File) => uploadAvatarTo(`/users/${encodeURIComponent(id)}/avatar`, file),
  removeUserAvatar: (id: string) => apiFetch<UserAccount>(`/users/${encodeURIComponent(id)}/avatar`, { method: "DELETE" }),
  /** Lädt ein Profilbild (avatarUrl aus UserAccount/Login, relativ zu /api) mit Token als Blob. */
  avatarBlob: async (avatarUrl: string) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    const res = await fetch(`${API}/api${avatarUrl}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.blob();
  },
  // Email Log
  emailLogs: (params = "") => apiFetch<any>(`/emails?${params}`),
  // Legal Texts
  legalTexts: () => apiFetch<any[]>("/legaltexts").then((list) => Array.isArray(list) ? list.map(normalizeLegalText) : list),
  createLegalText: (data: any) => apiFetch<any>("/legaltexts", { method: "POST", body: JSON.stringify(data) }).then(normalizeLegalText),
  updateLegalText: (id: string, data: any) => apiFetch<any>(`/legaltexts/${id}`, { method: "PUT", body: JSON.stringify(data) }).then(normalizeLegalText),
  deleteLegalText: (id: string) => apiFetch<any>(`/legaltexts/${id}`, { method: "DELETE" }),
  uploadLegalTextAttachment: async (id: string, file: File) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    const fd = new FormData(); fd.append("file", file);
    const res = await fetch(`${API}/api/legaltexts/${id}/attachment`, { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: fd });
    if (!res.ok) throw new Error(await res.text());
    return normalizeLegalText(await res.json());
  },
  deleteLegalTextAttachment: (id: string) => apiFetch<any>(`/legaltexts/${id}/attachment`, { method: "DELETE" }).then(normalizeLegalText),
  // Vorschau des PDFs, das für Text-AGB automatisch erzeugt und an Angebote/Verträge angehängt wird
  legalTextPdfBlob: async (id: string) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    const res = await fetch(`${API}/api/legaltexts/${id}/pdf`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!res.ok) throw new Error(await res.text());
    return res.blob();
  },
  legalTextAttachmentBlob: async (id: string) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    const res = await fetch(`${API}/api/legaltexts/${id}/attachment`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!res.ok) throw new Error(await res.text());
    return res.blob();
  },
  // Payment Terms
  paymentTerms: () => apiFetch<any>("/paymentterms"),
  createPaymentTerm: (data: any) => apiFetch<any>("/paymentterms", { method: "POST", body: JSON.stringify(data) }),
  updatePaymentTerm: (id: string, data: any) => apiFetch<any>(`/paymentterms/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deletePaymentTerm: (id: string) => apiFetch<any>(`/paymentterms/${id}`, { method: "DELETE" }),
  // Journal
  journalEntries: (params = "") => apiFetch<any>(`/journal?${params}`),
  createJournalEntry: (data: any) => apiFetch<any>("/journal", { method: "POST", body: JSON.stringify(data) }),
  postJournalEntry: (id: string) => apiFetch<any>(`/journal/${id}/post`, { method: "POST" }),
  // Chart of Accounts
  chartOfAccounts: () => apiFetch<any>("/accounts"),
  // Bank Transactions
  bankTransactions: (params = "") => apiFetch<any>(`/banktransactions?${params}`),
  matchBankTransaction: (id: string, data: any) => apiFetch<any>(`/banktransactions/${id}/match`, { method: "POST", body: JSON.stringify(data) }),
  // Email Templates
  emailTemplates: () => apiFetch<any>("/email-templates"),
  createEmailTemplate: (data: any) => apiFetch<any>("/email-templates", { method: "POST", body: JSON.stringify(data) }),
  updateEmailTemplate: (id: string, data: any) => apiFetch<any>(`/email-templates/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteEmailTemplate: (id: string) => apiFetch<any>(`/email-templates/${id}`, { method: "DELETE" }),
  // Contacts (all)
  allContacts: (params = "") => apiFetch<any>(`/contacts?${params}`),
  // Team Members
  teamMembers: () => apiFetch<any>("/teammembers"),
  teamMember: (id: string) => apiFetch<any>(`/teammembers/${id}`),
  createTeamMember: (data: any) => apiFetch<any>("/teammembers", { method: "POST", body: JSON.stringify(data) }),
  updateTeamMember: (id: string, data: any) => apiFetch<any>(`/teammembers/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteTeamMember: (id: string) => apiFetch<any>(`/teammembers/${id}`, { method: "DELETE" }),
  // Products
  products: () => apiFetch<any>("/products"),
  productById: (id: string) => apiFetch<any>(`/products/${id}`),
  createProduct: (data: any) => apiFetch<any>("/products", { method: "POST", body: JSON.stringify(data) }),
  updateProduct: (id: string, data: any) => apiFetch<any>(`/products/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteProduct: (id: string) => apiFetch<any>(`/products/${id}`, { method: "DELETE" }),
  addProductMember: (productId: string, teamMemberId: string) => apiFetch<any>(`/products/${productId}/members/${teamMemberId}`, { method: "POST" }),
  removeProductMember: (productId: string, teamMemberId: string) => apiFetch<any>(`/products/${productId}/members/${teamMemberId}`, { method: "DELETE" }),
  // Price Lists
  priceLists: (customerId: string) => apiFetch<any>(`/pricelists?customerId=${customerId}`),
  priceListTemplates: () => apiFetch<any>("/pricelists/templates"),
  priceList: (id: string) => apiFetch<any>(`/pricelists/${id}`),
  createPriceList: (data: any) => apiFetch<any>("/pricelists", { method: "POST", body: JSON.stringify(data) }),
  clonePriceList: (data: any) => apiFetch<any>("/pricelists/clone", { method: "POST", body: JSON.stringify(data) }),
  updatePriceList: (id: string, data: any) => apiFetch<any>(`/pricelists/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deletePriceList: (id: string) => apiFetch<any>(`/pricelists/${id}`, { method: "DELETE" }),
  addPriceListItem: (id: string, data: any) => apiFetch<any>(`/pricelists/${id}/items`, { method: "POST", body: JSON.stringify(data) }),
  updatePriceListItem: (id: string, itemId: string, data: any) => apiFetch<any>(`/pricelists/${id}/items/${itemId}`, { method: "PUT", body: JSON.stringify(data) }),
  deletePriceListItem: (id: string, itemId: string) => apiFetch<any>(`/pricelists/${id}/items/${itemId}`, { method: "DELETE" }),
  // Opportunities
  opportunities: (params?: string) => apiFetch<any>(`/opportunities${params ? "?" + params : ""}`),
  opportunityById: (id: string) => apiFetch<any>(`/opportunities/${id}`),
  createOpportunity: (data: any) => apiFetch<any>("/opportunities", { method: "POST", body: JSON.stringify(data) }),
  updateOpportunity: (id: string, data: any) => apiFetch<any>(`/opportunities/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  updateOpportunityStage: (id: string, data: any) => apiFetch<any>(`/opportunities/${id}/stage`, { method: "PUT", body: JSON.stringify(data) }),
  deleteOpportunity: (id: string) => apiFetch<any>(`/opportunities/${id}`, { method: "DELETE" }),
  // Support Tickets
  tickets: (params?: string) => apiFetch<any>(`/tickets${params ? "?" + params : ""}`),
  ticketById: (id: string) => apiFetch<any>(`/tickets/${id}`),
  createTicket: (data: any) => apiFetch<any>("/tickets", { method: "POST", body: JSON.stringify(data) }),
  updateTicket: (id: string, data: any) => apiFetch<any>(`/tickets/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  updateTicketStatus: (id: string, data: any) => apiFetch<any>(`/tickets/${id}/status`, { method: "PUT", body: JSON.stringify(data) }),
  addTicketComment: (id: string, data: any) => apiFetch<any>(`/tickets/${id}/comments`, { method: "POST", body: JSON.stringify(data) }),
  deleteTicket: (id: string) => apiFetch<any>(`/tickets/${id}`, { method: "DELETE" }),
  // CRM Activities
  crmActivities: (params?: string) => apiFetch<any>(`/crmactivities${params ? "?" + params : ""}`),
  crmActivityById: (id: string) => apiFetch<any>(`/crmactivities/${id}`),
  createCrmActivity: (data: any) => apiFetch<any>("/crmactivities", { method: "POST", body: JSON.stringify(data) }),
  updateCrmActivity: (id: string, data: any) => apiFetch<any>(`/crmactivities/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  completeCrmActivity: (id: string, data?: any) => apiFetch<any>(`/crmactivities/${id}/complete`, { method: "PUT", body: JSON.stringify(data ?? {}) }),
  deleteCrmActivity: (id: string) => apiFetch<any>(`/crmactivities/${id}`, { method: "DELETE" }),
  // Berichte
  reportRevenueByCustomer: (year?: number) => apiFetch<any>(`/reports/revenue-by-customer${year ? `?year=${year}` : ""}`),
  reportExpenseByCategory: (year?: number, month?: number) => apiFetch<any>(`/reports/expense-by-category?${year ? `year=${year}` : ""}${month ? `&month=${month}` : ""}`),
  reportMonthlyFinance: (year?: number) => apiFetch<any>(`/reports/monthly-finance${year ? `?year=${year}` : ""}`),
  // Globale Suche
  globalSearch: (q: string) => apiFetch<any>(`/search?q=${encodeURIComponent(q)}&limit=5`),
  // Kalender
  calendarEvents: (from?: string, to?: string) => apiFetch<any>(`/calendar${from ? `?from=${from}&to=${to}` : ""}`),
  // Kundendokumente
  customerDocuments: (customerId: string) => apiFetch<any>(`/customers/${customerId}/documents`),
  deleteCustomerDocument: (customerId: string, docId: string) => apiFetch<void>(`/customers/${customerId}/documents/${docId}`, { method: "DELETE" }),
  customerDocumentDownloadUrl: (customerId: string, docId: string) => `${typeof window !== "undefined" ? (process.env.NEXT_PUBLIC_API_URL || "http://localhost:9000") : ""}/api/customers/${customerId}/documents/${docId}/download`,
  uploadCustomerDocument: async (customerId: string, file: File, notes?: string) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:9000";
    const fd = new FormData();
    fd.append("file", file);
    if (notes) fd.append("notes", notes);
    const res = await fetch(`${API}/api/customers/${customerId}/documents`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: fd,
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },
  // Contract Templates (Vertragsvorlagen)
  contractTemplates: () => apiFetch<any[]>("/contracttemplates"),
  createContractTemplate: (data: any) => apiFetch<any>("/contracttemplates", { method: "POST", body: JSON.stringify(data) }),
  updateContractTemplate: (id: string, data: any) => apiFetch<any>(`/contracttemplates/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteContractTemplate: (id: string) => apiFetch<any>(`/contracttemplates/${id}`, { method: "DELETE" }),
  // Agency Contracts (Verträge)
  contractTriage: () => apiFetch<any[]>("/agencycontracts/triage"),
  agencyContracts: () => apiFetch<any[]>("/agencycontracts"),
  agencyContract: (id: string) => apiFetch<any>(`/agencycontracts/${id}`),
  agencyContractByQuote: (quoteId: string) => apiFetch<any>(`/agencycontracts/by-quote/${quoteId}`),
  agencyContractBySubscription: (subscriptionId: string) => apiFetch<any>(`/agencycontracts/by-subscription/${subscriptionId}`),
  createAgencyContract: (data: any) => apiFetch<any>("/agencycontracts", { method: "POST", body: JSON.stringify(data) }),
  contractPartyPreview: (params: { quoteId?: string; subscriptionId?: string }) => {
    const qs = params.quoteId ? `quoteId=${params.quoteId}` : `subscriptionId=${params.subscriptionId}`;
    return apiFetch<any>(`/agencycontracts/party-preview?${qs}`);
  },
  generateAgencyContract: (data: any) => apiFetch<any>("/agencycontracts/from-wizard", { method: "POST", body: JSON.stringify(data) }),
  // Vertrags-Agent (KI): nur Vorschlag, gespeichert wird erst über generateAgencyContract
  contractAiStatus: () => apiFetch<{ enabled: boolean; model: string | null; runsThisMonth: number; monthlyLimit: number }>("/contract-ai/status"),
  contractAiDraft: (data: { customerId: string; beschreibung: string }) => apiFetch<ContractAiDraft>("/contract-ai/draft", { method: "POST", body: JSON.stringify(data) }),
  updateAgencyContractSections: (id: string, sections: any[]) => apiFetch<any>(`/agencycontracts/${id}/sections`, { method: "PUT", body: JSON.stringify({ sections }) }),
  signAndSendAgencyContract: (id: string) => apiFetch<any>(`/agencycontracts/${id}/sign-and-send`, { method: "POST" }),
  // Contract Clause Blocks (Leistungsbausteine)
  contractClauseBlocks: () => apiFetch<any[]>("/contractclauseblocks"),
  createContractClauseBlock: (data: any) => apiFetch<any>("/contractclauseblocks", { method: "POST", body: JSON.stringify(data) }),
  updateContractClauseBlock: (id: string, data: any) => apiFetch<any>(`/contractclauseblocks/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteContractClauseBlock: (id: string) => apiFetch<any>(`/contractclauseblocks/${id}`, { method: "DELETE" }),
  agencyContractPdf: (id: string) => `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"}/api/agencycontracts/${id}/pdf`,
  agencyContractPdfBlob: async (id: string) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
    const res = await fetch(`${API}/api/agencycontracts/${id}/pdf`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!res.ok) throw new Error(await res.text());
    return res.blob();
  },
  // Schnittstellen: API-Schlüssel für GentleHub & Co.
  integrationKeys: () => apiFetch<any[]>("/integration-keys"),
  createIntegrationKey: (name: string) => apiFetch<any>("/integration-keys", { method: "POST", body: JSON.stringify({ name }) }),
  revokeIntegrationKey: (id: string) => apiFetch<any>(`/integration-keys/${id}/revoke`, { method: "POST" }),
  // Website-Rechtstexte-Generator (Konfiguration je Kunde)
  websiteLegal: (customerId: string) => apiFetch<any>(`/website-legal/${customerId}`),
  saveWebsiteLegal: (customerId: string, config: any) => apiFetch<any>(`/website-legal/${customerId}`, { method: "PUT", body: JSON.stringify(config) }),
  // Rechts-Ablauf pro Projekt (Legal-Cockpit-Workflow)
  legalWorkflows: () => apiFetch<any[]>("/legal-workflows"),
  legalWorkflow: (quoteId: string) => apiFetch<any>(`/legal-workflows/${quoteId}`),
  updateLegalWorkflowItem: (quoteId: string, data: { key: string; state: string; note?: string | null }) => apiFetch<any>(`/legal-workflows/${quoteId}/items`, { method: "PUT", body: JSON.stringify(data) }),
  sendLegalRightsRequest: (quoteId: string, data: { recipientEmail?: string }) => apiFetch<any>(`/legal-workflows/${quoteId}/rights-request`, { method: "POST", body: JSON.stringify(data) }),
  sendLegalAcceptanceRequest: (quoteId: string, data: { recipientEmail?: string; scope?: string; deadlineDays?: number }) => apiFetch<any>(`/legal-workflows/${quoteId}/acceptance-request`, { method: "POST", body: JSON.stringify(data) }),
  publicRightsRelease: (token: string) => publicFetch<any>(`/public/legal/rights/${token}`),
  confirmPublicRightsRelease: (token: string, data: any) => publicFetch<any>(`/public/legal/rights/${token}`, { method: "POST", body: JSON.stringify(data) }),
  publicAcceptance: (token: string) => publicFetch<any>(`/public/legal/acceptance/${token}`),
  processPublicAcceptance: (token: string, data: any) => publicFetch<any>(`/public/legal/acceptance/${token}`, { method: "POST", body: JSON.stringify(data) }),
  // Agency Contract public signing (token link)
  agencyContractApproval: (token: string) => apiFetch<any>(`/contract-approval/${token}`),
  processAgencyContractApproval: (token: string, data: any) => apiFetch<any>(`/contract-approval/${token}`, { method: "POST", body: JSON.stringify(data) }),
  agencyContractApprovalPdfBlob: async (token: string) => {
    const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
    const res = await fetch(`${API}/api/contract-approval/${token}/pdf`);
    if (!res.ok) throw new Error(await res.text());
    return res.blob();
  },  // Schätzungen (Aufwandsschätzungen)
  estimates: (params = "") => apiFetch<PagedResult<EstimateListItem>>(`/estimates?${params}`),
  estimate: (id: string) => apiFetch<EstimateDetail>(`/estimates/${id}`),
  createEstimate: (data: SaveEstimateRequest) => apiFetch<EstimateDetail>("/estimates", { method: "POST", body: JSON.stringify(data) }),
  updateEstimate: (id: string, data: SaveEstimateRequest) => apiFetch<EstimateDetail>(`/estimates/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  duplicateEstimate: (id: string) => apiFetch<EstimateDetail>(`/estimates/${id}/duplicate`, { method: "POST" }),
  deleteEstimate: (id: string) => apiFetch<void>(`/estimates/${id}`, { method: "DELETE" }),
  createQuoteFromEstimate: (id: string, data: { priceMode: string }) => apiFetch<any>(`/estimates/${id}/create-quote`, { method: "POST", body: JSON.stringify(data) }),
  estimatePdfBlob: async (id: string) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
    const res = await fetch(`${API}/api/estimates/${id}/pdf`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!res.ok) throw new Error(await res.text());
    const cd = res.headers.get("Content-Disposition") || "";
    const m = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(cd);
    return { blob: await res.blob(), fileName: m ? decodeURIComponent(m[1]) : `Aufwandsschaetzung_${id}.pdf` };
  },
};

export interface ContractAiDraft {
  quoteId: string | null; subscriptionId: string | null; basisLabel: string | null;
  schnellstartTemplateId: string | null; templateName: string | null;
  leistungsBlockKeys: string[]; optionaleKlauselKeys: string[];
  verguetungBetrag: number; verguetungAnmerkung: string | null; zahlungsfristTage: number;
  hatFesteLaufzeit: boolean; laufzeitMonate: number | null; kuendigungsfristMonate: number | null;
  leistungsbeschreibung: string | null; begruendung: string | null; hinweise: string[]; model: string;
}

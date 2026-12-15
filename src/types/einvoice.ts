export interface EInvoiceParty {
  name?: string | null; street?: string | null; postcode?: string | null; city?: string | null; country?: string | null;
  vatId?: string | null; taxNumber?: string | null; email?: string | null; contactName?: string | null; phone?: string | null;
}
export interface EInvoiceLine { name?: string | null; description?: string | null; quantity: number; unit?: string | null; unitPrice: number; netAmount: number; vatPercent: number; }
export interface EInvoiceTax { category?: string | null; percent: number; basis: number; tax: number; exemptionReason?: string | null; }
export interface EInvoiceView {
  format: string; invoiceNumber?: string | null; typeCode: string; typeLabel: string; invoiceDate?: string | null; dueDate?: string | null;
  buyerReference?: string | null; periodStart?: string | null; periodEnd?: string | null;
  seller: EInvoiceParty; buyer: EInvoiceParty; lines: EInvoiceLine[]; taxes: EInvoiceTax[];
  netTotal: number; taxTotal: number; grossTotal: number; duePayable: number; currency: string;
  paymentTerms?: string | null; iban?: string | null; bic?: string | null; paymentReference?: string | null; notes: string[];
}
export interface EInvoiceImportResult { expenses: { id: string; expenseNumber?: string | null; grossAmount: number }[]; view: EInvoiceView; warning?: string | null; }
export interface SmallBusinessLimit {
  applies: boolean; year: number; previousYearRevenue: number; currentYearRevenue: number;
  previousYearLimit: number; currentYearLimit: number; level: "ok" | "info" | "warning" | "critical"; title?: string | null; message?: string | null;
}

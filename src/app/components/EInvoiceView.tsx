"use client";
import type { EInvoiceParty, EInvoiceView as View } from "@/types/einvoice";

const eur = (v: number, cur = "EUR") => `${v.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${cur === "EUR" ? "€" : cur}`;
// UN/ECE Rec. 20 Einheiten, die in Rechnungen häufig vorkommen
const UNITS: Record<string, string> = { HUR: "Std.", MIN: "Min.", DAY: "Tag(e)", WEE: "Woche(n)", MON: "Monat(e)", ANN: "Jahr(e)", LS: "pauschal", H87: "Stk.", C62: "Stk.", XPP: "Stk.", KGM: "kg", MTR: "m", MTK: "m²", LTR: "l", KMT: "km", KWH: "kWh" };
const unit = (u?: string | null) => (u ? UNITS[u] ?? u : "");
const date = (v?: string | null) => (v ? new Date(v).toLocaleDateString("de-DE") : "—");

function Party({ title, p }: { title: string; p: EInvoiceParty }) {
  return (
    <div>
      <div className="text-xs text-muted mb-1">{title}</div>
      <div className="font-medium">{p.name || "—"}</div>
      {p.street && <div className="text-sm">{p.street}</div>}
      {(p.postcode || p.city) && <div className="text-sm">{[p.postcode, p.city].filter(Boolean).join(" ")}{p.country && p.country !== "DE" ? `, ${p.country}` : ""}</div>}
      {p.vatId && <div className="text-xs text-muted mt-1">USt-IdNr. {p.vatId}</div>}
      {p.taxNumber && <div className="text-xs text-muted">St.-Nr. {p.taxNumber}</div>}
      {(p.contactName || p.email || p.phone) && <div className="text-xs text-muted mt-1">{[p.contactName, p.email, p.phone].filter(Boolean).join(" · ")}</div>}
    </div>
  );
}

/** Lesbare Darstellung einer eingegangenen E-Rechnung (XRechnung/ZUGFeRD). Maßgeblich bleibt die gespeicherte Originaldatei. */
export default function EInvoiceView({ view }: { view: View }) {
  return (
    <div className="space-y-4 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">{view.format}</span>
        <span className="text-xs px-2 py-0.5 rounded-full bg-background border border-border">{view.typeLabel}</span>
        <span className="font-medium">Nr. {view.invoiceNumber || "—"}</span>
        <span className="text-muted">vom {date(view.invoiceDate)}</span>
        {view.dueDate && <span className="text-muted">· fällig {date(view.dueDate)}</span>}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Party title="Lieferant (Verkäufer)" p={view.seller} />
        <Party title="Rechnungsempfänger" p={view.buyer} />
      </div>
      {(view.periodStart || view.buyerReference) && (
        <div className="text-xs text-muted">
          {[view.periodStart ? `Leistungszeitraum ${date(view.periodStart)} – ${date(view.periodEnd)}` : null,
            view.buyerReference ? `Käuferreferenz ${view.buyerReference}` : null].filter(Boolean).join(" · ")}
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border text-xs text-muted">
              <th className="py-2 text-left">Position</th>
              <th className="py-2 text-right">Menge</th>
              <th className="py-2 text-right">Einzelpreis</th>
              <th className="py-2 text-right">USt</th>
              <th className="py-2 text-right">Netto</th>
            </tr>
          </thead>
          <tbody>
            {view.lines.map((l, i) => (
              <tr key={i} className="border-b border-border align-top">
                <td className="py-2 pr-2"><div>{l.name}</div>{l.description && <div className="text-xs text-muted whitespace-pre-line">{l.description}</div>}</td>
                <td className="py-2 text-right whitespace-nowrap">{l.quantity.toLocaleString("de-DE")} {unit(l.unit)}</td>
                <td className="py-2 text-right whitespace-nowrap">{eur(l.unitPrice, view.currency)}</td>
                <td className="py-2 text-right">{l.vatPercent.toLocaleString("de-DE")} %</td>
                <td className="py-2 text-right whitespace-nowrap">{eur(l.netAmount, view.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex justify-end">
        <div className="w-full max-w-xs space-y-1">
          <div className="flex justify-between"><span className="text-muted">Netto</span><span>{eur(view.netTotal, view.currency)}</span></div>
          {view.taxes.map((t, i) => (
            <div key={i} className="flex justify-between">
              <span className="text-muted">USt {t.percent.toLocaleString("de-DE")} %{t.exemptionReason ? ` (${t.exemptionReason})` : ""}</span>
              <span>{eur(t.tax, view.currency)}</span>
            </div>
          ))}
          <div className="flex justify-between font-semibold border-t border-border pt-1"><span>Brutto</span><span>{eur(view.grossTotal, view.currency)}</span></div>
          {view.duePayable !== view.grossTotal && <div className="flex justify-between"><span className="text-muted">Zahlbetrag</span><span>{eur(view.duePayable, view.currency)}</span></div>}
        </div>
      </div>
      {(view.iban || view.paymentTerms || view.paymentReference) && (
        <div className="text-xs text-muted space-y-0.5">
          {view.paymentTerms && <div>{view.paymentTerms}</div>}
          {view.iban && <div>IBAN {view.iban}{view.bic ? ` · BIC ${view.bic}` : ""}</div>}
          {view.paymentReference && <div>Verwendungszweck {view.paymentReference}</div>}
        </div>
      )}
      {view.notes.length > 0 && <div className="text-xs text-muted whitespace-pre-line">{view.notes.join("\n")}</div>}
    </div>
  );
}

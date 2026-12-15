"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { SmallBusinessLimit } from "@/types/einvoice";

const eur = (v: number) => `${v.toLocaleString("de-DE", { maximumFractionDigits: 0 })} €`;

/** Hinweis zur Kleinunternehmergrenze (§ 19 UStG): nur sichtbar, wenn die Regelung eingestellt ist und eine Grenze näher rückt. */
export default function SmallBusinessBanner() {
  const [s, setS] = useState<SmallBusinessLimit | null>(null);
  useEffect(() => { api.smallBusinessLimit().then(setS).catch(() => {}); }, []);
  if (!s || !s.applies || s.level === "ok" || !s.title) return null;
  const tone = s.level === "critical" ? "bg-red-50 border-red-200 text-red-800" : s.level === "warning" ? "bg-amber-50 border-amber-200 text-amber-900" : "bg-blue-50 border-blue-200 text-blue-900";
  const pct = Math.min(100, Math.round((s.currentYearRevenue / s.previousYearLimit) * 100));
  return (
    <div className={`border rounded-xl px-4 py-3 text-sm ${tone}`} role="status">
      <div className="font-semibold">{s.title}</div>
      <div className="mt-0.5">{s.message}</div>
      <div className="mt-2 flex items-center gap-3 text-xs">
        <div className="flex-1 h-1.5 rounded-full bg-white/70 overflow-hidden"><div className="h-full bg-current opacity-60" style={{ width: `${pct}%` }} /></div>
        <span>{s.year}: {eur(s.currentYearRevenue)} · {s.year - 1}: {eur(s.previousYearRevenue)} · Grenzen 25.000 € / 100.000 €</span>
      </div>
      <div className="mt-1 text-xs opacity-75">Grundlage: finalisierte Rechnungen in Gentlesuite. Umsätze aus anderen Systemen zählen mit – bitte mit dem Steuerberater abgleichen.</div>
    </div>
  );
}

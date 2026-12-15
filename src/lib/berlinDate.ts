/**
 * Kalendertag (YYYY-MM-DD) in deutscher Zeit, für <input type="date">.
 * toISOString()/split("T") liefern den UTC-Tag – zwischen 0 und 1 Uhr (Sommer: 2 Uhr) wäre das der Vortag.
 */
export function berlinDate(value: Date | string | null | undefined = new Date()): string {
  if (value == null || value === "") return "";
  const d = typeof value === "string" ? new Date(value) : value;
  if (isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

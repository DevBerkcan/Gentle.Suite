/** Downloads mit sprechendem Dateinamen statt der Blob-Id. */

/** Dateiname aus Content-Disposition (filename* bevorzugt), sonst der Fallback – nie eine Id. */
export function fileNameFromResponse(res: Response, fallback: string): string {
  const cd = res.headers.get("Content-Disposition") || "";
  const star = /filename\*\s*=\s*(?:UTF-8|utf-8)''([^;]+)/.exec(cd);
  if (star) { try { return decodeURIComponent(star[1].trim().replace(/^"|"$/g, "")); } catch { /* fällt auf filename= zurück */ } }
  const plain = /filename\s*=\s*"?([^";]+)"?/i.exec(cd);
  return plain ? plain[1].trim() : fallback;
}

/** Speichert die Datei unter dem Namen im Download-Ordner (kein Vorschau-Tab). */
export function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/** Lädt eine Datei mit Token und gibt Inhalt plus Dateinamen zurück. */
export async function fetchFile(url: string, fallback: string): Promise<{ blob: Blob; fileName: string }> {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  const res = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) throw new Error(await res.text());
  return { blob: await res.blob(), fileName: fileNameFromResponse(res, fallback) };
}

/**
 * „Objekt kopieren“: findet einen freien Namen für die Kopie,
 * damit eine Variante neben dem Original gespeichert werden kann.
 */
export function nextCopyName(name: string, existingNames: string[]): string {
  const taken = new Set(existingNames.map((entry) => entry.trim()));
  // Aus „Haus (Kopie 2)“ wieder „Haus“ machen, damit Kopien von Kopien nicht verschachteln.
  const base = name.trim().replace(/\s*\(Kopie(?: \d+)?\)$/u, "").trim() || "Unbenanntes Objekt";
  const first = `${base} (Kopie)`;
  if (!taken.has(first)) return first;
  for (let index = 2; index < 1000; index += 1) {
    const candidate = `${base} (Kopie ${index})`;
    if (!taken.has(candidate)) return candidate;
  }
  return `${base} (Kopie ${Date.now()})`;
}

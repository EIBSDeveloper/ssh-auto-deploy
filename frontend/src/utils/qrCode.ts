/**
 * Returns stable, case-insensitive candidates for a QR payload.
 * Garment labels may contain either a plain application code or a full URL.
 * The URL forms are normalized so trailing slashes and URL path forms do not
 * cause a valid work order to be missed by a screen-level lookup.
 */
export function getQrCodeCandidates(value: string | null | undefined): string[] {
  const raw = String(value ?? "").trim();
  if (!raw) return [];

  const candidates = new Set<string>();
  const add = (candidate: string) => {
    const normalized = candidate.trim().toLowerCase();
    if (normalized) candidates.add(normalized);
  };

  add(raw);

  try {
    const parsed = new URL(raw);
    const pathname = parsed.pathname.replace(/\/+$/, "") || "/";
    const origin = parsed.origin.replace(/\/+$/, "");

    add(parsed.href.replace(/\/+$/, ""));
    add(`${origin}${pathname}`);
    add(pathname);
    add(pathname.replace(/^\/+/, ""));

    const lastSegment = pathname.split("/").filter(Boolean).pop();
    if (lastSegment) add(decodeURIComponent(lastSegment));
  } catch {
    // Plain QR identifiers do not need URL parsing.
  }

  return [...candidates];
}

export function qrCodeMatches(scanned: string | null | undefined, stored: string | null | undefined): boolean {
  const scannedCandidates = getQrCodeCandidates(scanned);
  const storedCandidates = getQrCodeCandidates(stored);
  if (!scannedCandidates.length || !storedCandidates.length) return false;

  const storedSet = new Set(storedCandidates);
  return scannedCandidates.some((candidate) => storedSet.has(candidate));
}

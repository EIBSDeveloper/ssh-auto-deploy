export function qrCodeCandidates(value) {
  const raw = String(value || '').trim();
  if (!raw) return [];

  const candidates = new Set();
  const add = (candidate) => {
    const rawCandidate = String(candidate || '').trim();
    if (!rawCandidate) return;
    candidates.add(rawCandidate);
    candidates.add(rawCandidate.toLowerCase());
  };

  add(raw);

  try {
    const parsed = new URL(raw);
    const pathname = parsed.pathname.replace(/\/+$/, '') || '/';
    const origin = parsed.origin.replace(/\/+$/, '');

    add(parsed.href.replace(/\/+$/, ''));
    add(`${origin}${pathname}`);
    add(pathname);
    add(pathname.replace(/^\/+/, ''));

    const lastSegment = pathname.split('/').filter(Boolean).pop();
    if (lastSegment) add(decodeURIComponent(lastSegment));
  } catch {
    // Plain QR identifiers are already covered by the raw candidate.
  }

  return [...candidates];
}

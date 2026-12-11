import { getApiBaseUrl, requestAuthenticatedBlob } from "@/lib/api";

function normalizeMediaPath(value: string): string {
  const raw = String(value || "").trim();
  if (!raw || raw.startsWith("blob:") || raw.startsWith("data:")) return raw;

  // Legacy records can contain malformed nested URLs such as:
  // /api/v1/http://192.168.3.122:4000/api/v1/files/<file>
  // or an absolute URL already wrapped by the API prefix. Extract the final
  // protected-media filename and always rebuild a canonical API-relative URL.
  const candidates = [raw];
  const embeddedHttpIndex = raw.search(/https?:\/\//i);
  if (embeddedHttpIndex > 0) candidates.push(raw.slice(embeddedHttpIndex));

  for (const candidate of candidates) {
    try {
      const parsed = /^https?:\/\//i.test(candidate)
        ? new URL(candidate)
        : new URL(candidate, window.location.origin);
      const pathname = parsed.pathname.replace(/\\/g, "/");
      const match = pathname.match(/\/(?:files|uploads)\/([^/?#]+)$/i);
      if (match?.[1]) {
        return `${getApiBaseUrl()}/files/${encodeURIComponent(decodeURIComponent(match[1]))}`;
      }
    } catch {
      // Continue with the raw path candidates below.
    }
  }

  const pathMatch = raw.match(/\/(?:files|uploads)\/([^/?#]+)$/i);
  if (pathMatch?.[1]) {
    return `${getApiBaseUrl()}/files/${encodeURIComponent(decodeURIComponent(pathMatch[1]))}`;
  }

  // A filename-only value is also treated as a protected upload filename.
  if (!raw.includes("/") && !raw.includes(":")) {
    return `${getApiBaseUrl()}/files/${encodeURIComponent(raw)}`;
  }

  // Preserve only genuinely external absolute URLs. requestAuthenticatedBlob()
  // knows how to fetch absolute URLs without corrupting their protocol.
  return raw;
}

export function isLocalObjectUrl(value?: string | null): boolean {
  return Boolean(value && (value.startsWith("blob:") || value.startsWith("data:")));
}

export async function loadProtectedMedia(value: string): Promise<string> {
  const normalized = normalizeMediaPath(value);

  if (isLocalObjectUrl(normalized)) return normalized;

  const response = await requestAuthenticatedBlob(normalized);
  return URL.createObjectURL(response);
}

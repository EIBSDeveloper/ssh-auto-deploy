import { getApiBaseUrl, requestAuthenticatedBlob } from "@/lib/api";

const PROTECTED_MEDIA_FOLDERS = new Set(["purchase_order", "user", "qa", "rework"]);

function normalizeMediaPath(value: string): string {
  const raw = String(value || "").trim();
  if (!raw || raw.startsWith("blob:") || raw.startsWith("data:")) return raw;

  // Legacy records can contain malformed nested URLs. Always rebuild a
  // canonical protected-media URL while preserving the upload folder.
  const candidates = [raw];
  const embeddedHttpIndex = raw.search(/https?:\/\//i);
  if (embeddedHttpIndex > 0) candidates.push(raw.slice(embeddedHttpIndex));

  for (const candidate of candidates) {
    try {
      const parsed = /^https?:\/\//i.test(candidate)
        ? new URL(candidate)
        : new URL(candidate, window.location.origin);
      const pathname = parsed.pathname.replace(/\\/g, "/");
      const match = pathname.match(/\/(?:files|uploads)\/([^/?#]+)\/([^/?#]+)$/i);
      if (match?.[1] && match?.[2] && PROTECTED_MEDIA_FOLDERS.has(decodeURIComponent(match[1]))) {
        return `${getApiBaseUrl()}/files/${encodeURIComponent(decodeURIComponent(match[1]))}/${encodeURIComponent(decodeURIComponent(match[2]))}`;
      }

      const flatMatch = pathname.match(/\/(?:files|uploads)\/([^/?#]+)$/i);
      if (flatMatch?.[1]) {
        return `${getApiBaseUrl()}/files/${encodeURIComponent(decodeURIComponent(flatMatch[1]))}`;
      }
    } catch {
      // Continue with the raw path candidates below.
    }
  }

  const folderMatch = raw.match(/\/(?:files|uploads)\/([^/?#]+)\/([^/?#]+)$/i);
  if (folderMatch?.[1] && folderMatch?.[2] && PROTECTED_MEDIA_FOLDERS.has(decodeURIComponent(folderMatch[1]))) {
    return `${getApiBaseUrl()}/files/${encodeURIComponent(decodeURIComponent(folderMatch[1]))}/${encodeURIComponent(decodeURIComponent(folderMatch[2]))}`;
  }

  const pathMatch = raw.match(/\/(?:files|uploads)\/([^/?#]+)$/i);
  if (pathMatch?.[1]) {
    return `${getApiBaseUrl()}/files/${encodeURIComponent(decodeURIComponent(pathMatch[1]))}`;
  }

  if (!raw.includes("/") && !raw.includes(":")) {
    return `${getApiBaseUrl()}/files/${encodeURIComponent(raw)}`;
  }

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

import { api } from "@/lib/api";

export interface UserPreferences {
  timezone: string;
  dateFormat: "DD/MM/YYYY" | "MM/DD/YYYY" | "YYYY-MM-DD" | string;
  pageSize: number;
  landingPage?: string;
  autoRefresh?: boolean;
  refreshInterval?: number;
  defaultWorkStatus?: string;
  qrSound?: boolean;
}

const DEFAULT_USER_PREFERENCES: UserPreferences = {
  timezone: "Asia/Kolkata",
  dateFormat: "DD/MM/YYYY",
  pageSize: 10,
};

let cachedPreferences: UserPreferences = { ...DEFAULT_USER_PREFERENCES };
let preferencesPromise: Promise<UserPreferences> | null = null;
let preferencesLoaded = false;

export async function loadUserPreferences(force = false): Promise<UserPreferences> {
  if (!force && preferencesLoaded) return cachedPreferences;
  if (!force && preferencesPromise) return preferencesPromise;
  preferencesPromise = api.get<{ preferences?: Partial<UserPreferences> }>("/settings")
    .then((result) => {
      cachedPreferences = {
        ...DEFAULT_USER_PREFERENCES,
        ...(result.preferences || {}),
        pageSize: Math.max(1, Number(result.preferences?.pageSize || DEFAULT_USER_PREFERENCES.pageSize)),
      };
      preferencesLoaded = true;
      return cachedPreferences;
    })
    .catch(() => cachedPreferences)
    .finally(() => {
      preferencesPromise = null;
    });
  return preferencesPromise;
}

export function getCachedUserPreferences(): UserPreferences {
  return { ...cachedPreferences };
}

export function setUserPreferences(preferences: Partial<UserPreferences>): UserPreferences {
  preferencesLoaded = true;
  cachedPreferences = { ...cachedPreferences, ...preferences };
  window.dispatchEvent(new CustomEvent("user-preferences:updated", { detail: cachedPreferences }));
  return { ...cachedPreferences };
}

function dateParts(value: string | Date, timezone: string) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(date);
  return Object.fromEntries(parts.filter((part) => part.type !== "literal").map((part) => [part.type, part.value])) as Record<string, string>;
}

export function formatUserDate(value?: string | Date | null, preferences = getCachedUserPreferences()): string {
  if (!value) return "—";
  const parts = dateParts(value, preferences.timezone || DEFAULT_USER_PREFERENCES.timezone);
  if (!parts) return "—";
  switch (preferences.dateFormat) {
    case "MM/DD/YYYY": return `${parts.month}/${parts.day}/${parts.year}`;
    case "YYYY-MM-DD": return `${parts.year}-${parts.month}-${parts.day}`;
    default: return `${parts.day}/${parts.month}/${parts.year}`;
  }
}

export function formatUserDateTime(value?: string | Date | null, preferences = getCachedUserPreferences()): string {
  if (!value) return "—";
  const parts = dateParts(value, preferences.timezone || DEFAULT_USER_PREFERENCES.timezone);
  if (!parts) return "—";
  return `${formatUserDate(value, preferences)} ${parts.hour}:${parts.minute}:${parts.second}`;
}

export function getUserPageSize(preferences = getCachedUserPreferences()): number {
  const value = Number(preferences.pageSize);
  return Number.isFinite(value) && value > 0 ? value : DEFAULT_USER_PREFERENCES.pageSize;
}

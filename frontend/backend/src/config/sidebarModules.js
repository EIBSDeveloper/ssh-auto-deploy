import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// The shared manifest is the single source of truth for sidebar modules.
// Keep the repository's /shared folder beside Backend and Frontend in deployments.
const manifestPath = fileURLToPath(new URL('../../shared/sidebar-modules.json', import.meta.url));
let parsed;

try {
  parsed = JSON.parse(readFileSync(manifestPath, 'utf8'));
} catch (error) {
  throw new Error(`Unable to load sidebar module manifest at ${path.resolve(manifestPath)}: ${error.message}`);
}

if (!Array.isArray(parsed) || parsed.length === 0) {
  throw new Error('The shared sidebar module manifest must be a non-empty JSON array.');
}

const seen = new Set();
for (const [index, item] of parsed.entries()) {
  if (!item || typeof item.key !== 'string' || !/^[a-z][a-z0-9-]*$/.test(item.key)) {
    throw new Error(`Invalid sidebar module key at index ${index}.`);
  }
  if (seen.has(item.key)) throw new Error(`Duplicate sidebar module key: ${item.key}.`);
  if (typeof item.name !== 'string' || !item.name.trim()
    || typeof item.category !== 'string' || !item.category.trim()
    || typeof item.section !== 'string' || !item.section.trim()
    || !Number.isFinite(Number(item.sortOrder))) {
    throw new Error(`Sidebar module ${item.key} must define a name, category, section and numeric sortOrder.`);
  }
  if (item.description !== undefined && typeof item.description !== 'string') {
    throw new Error(`Sidebar module ${item.key} has an invalid description.`);
  }
  if (item.superAdminOnly !== undefined && typeof item.superAdminOnly !== 'boolean') {
    throw new Error(`Sidebar module ${item.key} has an invalid superAdminOnly flag.`);
  }
  seen.add(item.key);
}

export const SIDEBAR_MODULES = Object.freeze(parsed.map((item) => Object.freeze({
  key: item.key,
  name: item.name,
  description: item.description || `${item.name} access.`,
  category: item.category,
  section: item.section,
  sortOrder: Number(item.sortOrder) || 100,
  superAdminOnly: item.superAdminOnly === true
})));

export const SIDEBAR_MODULE_KEYS = Object.freeze(SIDEBAR_MODULES.map((item) => item.key));
export default SIDEBAR_MODULES;

// Actions are stable authorization primitives. The module catalogue itself is
// intentionally not declared here; it is loaded from the shared frontend
// sidebar manifest by the permission seeder.
export const ACTIONS = Object.freeze([
  'view',
  'create',
  'update',
  'delete',
  'approve',
  'export',
  'manage'
]);

export const DEFAULT_ROLE_ACTIONS = Object.freeze({
  view: true,
  create: true,
  update: true,
  delete: false,
  approve: true,
  export: true,
  manage: false
});

export const SUPER_ADMIN_ACTIONS = Object.freeze(Object.fromEntries(ACTIONS.map((action) => [action, true])));

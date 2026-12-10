import test from 'node:test';
import assert from 'node:assert/strict';
import { ACTIONS, DEFAULT_ROLE_ACTIONS, SUPER_ADMIN_ACTIONS } from '../src/constants/permissions.js';
import { SIDEBAR_MODULES, SIDEBAR_MODULE_KEYS } from '../src/config/sidebarModules.js';

test('permission action catalogue contains the supported authorization actions', () => {
  assert.deepEqual(ACTIONS, ['view', 'create', 'update', 'delete', 'approve', 'export', 'manage']);
});

test('permission modules are loaded from the shared sidebar manifest', () => {
  assert.equal(SIDEBAR_MODULES.length, 10);
  assert.deepEqual(SIDEBAR_MODULE_KEYS, SIDEBAR_MODULES.map((module) => module.key));
  assert.equal(new Set(SIDEBAR_MODULE_KEYS).size, SIDEBAR_MODULE_KEYS.length);
  assert.ok(SIDEBAR_MODULES.some((module) => module.key === 'dashboard'));
});

test('user and role management is marked Super Admin-only in the seeded catalogue', () => {
  const module = SIDEBAR_MODULES.find((item) => item.key === 'user-management');
  assert.ok(module);
  assert.equal(module.superAdminOnly, true);
});

test('new custom roles receive conservative defaults and Super Admin receives all actions', () => {
  for (const action of ACTIONS) {
    assert.equal(typeof DEFAULT_ROLE_ACTIONS[action], 'boolean');
    assert.equal(SUPER_ADMIN_ACTIONS[action], true);
  }
  assert.equal(DEFAULT_ROLE_ACTIONS.delete, false);
  assert.equal(DEFAULT_ROLE_ACTIONS.approve, true);
  assert.equal(DEFAULT_ROLE_ACTIONS.manage, false);
  assert.equal(DEFAULT_ROLE_ACTIONS.view, true);
});

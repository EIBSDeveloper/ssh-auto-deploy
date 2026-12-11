export type Combinator = 'AND' | 'OR';

export type QueryFieldType = 'text' | 'number' | 'date' | 'select' | 'boolean' | 'array';

export type QueryOperator =
    | 'contains'
    | 'not_contains'
    | 'equals'
    | 'not_equals'
    | 'starts_with'
    | 'ends_with'
    | 'in_list'
    | 'regex'
    | 'gt'
    | 'gte'
    | 'lt'
    | 'lte'
    | 'between'
    | 'after'
    | 'before'
    | 'is_empty'
    | 'is_not_empty'
    | 'is_true'
    | 'is_false';

export type QueryFieldDef = {
    key: string;
    label: string;
    type: QueryFieldType;
    group?: string;
    options?: string[];
    placeholder?: string;
    accessor?: (row: any) => any;
};

export type QueryRule = {
    id: string;
    field: string;
    operator: QueryOperator;
    value: string;
    valueTo?: string;
};

export type QueryGroup = {
    id: string;
    combinator: Combinator;
    rules: QueryRule[];
};

export type QueryFilterState = {
    rootCombinator: Combinator;
    groups: QueryGroup[];
};

export type SavedQueryPreset = {
    id: string;
    name: string;
    state: QueryFilterState;
    createdAt?: string;
};

export const OPERATOR_LABELS: Record<QueryOperator, string> = {
    contains: 'contains',
    not_contains: 'does not contain',
    equals: 'equals (=)',
    not_equals: 'not equals (!=)',
    starts_with: 'starts with',
    ends_with: 'ends with',
    in_list: 'in list (comma separated)',
    regex: 'matches regex',
    gt: 'greater than (>)',
    gte: 'at least (>=)',
    lt: 'less than (<)',
    lte: 'at most (<=)',
    between: 'between',
    after: 'on or after',
    before: 'on or before',
    is_empty: 'is empty',
    is_not_empty: 'is not empty',
    is_true: 'is Yes / True',
    is_false: 'is No / False',
};

export const OPERATORS_BY_TYPE: Record<QueryFieldType, QueryOperator[]> = {
    text: ['contains', 'not_contains', 'equals', 'not_equals', 'starts_with', 'ends_with', 'in_list', 'regex', 'is_empty', 'is_not_empty'],
    array: ['contains', 'not_contains', 'equals', 'not_equals', 'starts_with', 'ends_with', 'in_list', 'is_empty', 'is_not_empty'],
    select: ['equals', 'not_equals', 'contains', 'not_contains', 'in_list', 'is_empty', 'is_not_empty'],
    number: ['equals', 'not_equals', 'gt', 'gte', 'lt', 'lte', 'between', 'in_list', 'is_empty', 'is_not_empty'],
    date: ['after', 'before', 'between', 'equals', 'contains', 'is_empty', 'is_not_empty'],
    boolean: ['is_true', 'is_false'],
};

export const UNARY_OPERATORS = new Set<QueryOperator>(['is_empty', 'is_not_empty', 'is_true', 'is_false']);

const makeUid = (prefix: string) =>
    `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

export function getOperatorsForField(field?: QueryFieldDef): QueryOperator[] {
    return OPERATORS_BY_TYPE[field?.type || 'text'] || OPERATORS_BY_TYPE.text;
}

export function createEmptyRule(field?: QueryFieldDef): QueryRule {
    const ops = getOperatorsForField(field);
    return {
        id: makeUid('rule'),
        field: field?.key || '',
        operator: ops[0] || 'contains',
        value: '',
        valueTo: '',
    };
}

export function createEmptyGroup(field?: QueryFieldDef, combinator: Combinator = 'AND'): QueryGroup {
    return {
        id: makeUid('grp'),
        combinator,
        rules: [createEmptyRule(field)],
    };
}

export function createInitialQueryState(fields: QueryFieldDef[]): QueryFilterState {
    return {
        rootCombinator: 'AND',
        groups: [createEmptyGroup(fields[0], 'AND')],
    };
}

export function isRuleRunnable(rule: QueryRule): boolean {
    if (!rule.field) return false;
    if (UNARY_OPERATORS.has(rule.operator)) return true;
    if (rule.operator === 'between') {
        return rule.value.trim() !== '' || (rule.valueTo?.trim() ?? '') !== '';
    }
    return rule.value.trim() !== '';
}

export function isQueryActive(state: QueryFilterState): boolean {
    return state.groups.some((g) => g.rules.some(isRuleRunnable));
}

export function countRunnableRules(state: QueryFilterState): number {
    return state.groups.reduce((acc, g) => acc + g.rules.filter(isRuleRunnable).length, 0);
}

const SKIP_AUTO_KEYS = new Set(['id', 'orders', 'items', 'variants', 'ledger', 'tracking_data', 'breakdown', 'dbOrder', 'raw']);

const formatKeyLabel = (key: string) =>
    key
        .replace(/\./g, ' -> ')
        .replace(/_/g, ' ')
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/\b\w/g, (c) => c.toUpperCase());

function inferFieldType(key: string, sampleValues: any[]): QueryFieldType {
    const lowerKey = key.toLowerCase();
    if (lowerKey.includes('date') || lowerKey.includes('joined') || lowerKey.endsWith('_at')) {
        return 'date';
    }
    const nonNull = sampleValues.filter((v) => v !== null && v !== undefined && v !== '');
    if (nonNull.length === 0) return 'text';
    if (nonNull.every((v) => typeof v === 'boolean')) return 'boolean';
    if (nonNull.every((v) => typeof v === 'number')) return 'number';
    if (nonNull.some((v) => Array.isArray(v))) return 'array';
    return 'text';
}

/**
 * Combines explicit page schema fields with dynamically discovered fields
 * from live record payloads so users can filter literally any field or nested key.
 */
export function discoverDynamicFields(records: any[], baseFields: QueryFieldDef[]): QueryFieldDef[] {
    const existingKeys = new Set(baseFields.map((f) => f.key));
    const discoveredSamples = new Map<string, any[]>();
    const sampleSlice = records.slice(0, 25);

    for (const rec of sampleSlice) {
        if (!rec || typeof rec !== 'object') continue;
        for (const [k, v] of Object.entries(rec)) {
            if (k.startsWith('__') || existingKeys.has(k) || SKIP_AUTO_KEYS.has(k)) continue;
            if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
                for (const [subK, subV] of Object.entries(v)) {
                    const path = `${k}.${subK}`;
                    if (existingKeys.has(path) || (subV !== null && typeof subV === 'object')) continue;
                    const arr = discoveredSamples.get(path) || [];
                    arr.push(subV);
                    discoveredSamples.set(path, arr);
                }
                continue;
            }
            const arr = discoveredSamples.get(k) || [];
            arr.push(v);
            discoveredSamples.set(k, arr);
        }
    }

    const autoFields: QueryFieldDef[] = [];
    for (const [key, samples] of discoveredSamples.entries()) {
        autoFields.push({
            key,
            label: formatKeyLabel(key),
            type: inferFieldType(key, samples),
            group: 'All Other Data Fields',
        });
    }

    autoFields.sort((a, b) => a.label.localeCompare(b.label));
    return [...baseFields, ...autoFields];
}

function resolvePathValues(target: any, parts: string[]): any[] {
    if (target === null || target === undefined) return [];
    if (parts.length === 0) {
        return Array.isArray(target) ? target.flatMap((x) => resolvePathValues(x, [])) : [target];
    }
    if (Array.isArray(target)) {
        return target.flatMap((item) => resolvePathValues(item, parts));
    }
    if (typeof target === 'object') {
        const [head, ...rest] = parts;
        return resolvePathValues(target[head], rest);
    }
    return [];
}

export function extractFieldValue(
    row: any,
    fieldKey: string,
    fields: QueryFieldDef[],
    isPinnedFn?: (row: any) => boolean
): any {
    if (fieldKey === '__is_pinned') {
        return Boolean(isPinnedFn?.(row));
    }
    const def = fields.find((f) => f.key === fieldKey);
    if (def?.accessor) {
        return def.accessor(row);
    }
    if (!fieldKey.includes('.')) {
        return row?.[fieldKey];
    }
    const vals = resolvePathValues(row, fieldKey.split('.'));
    return vals.length <= 1 ? vals[0] : vals;
}

function toNumeric(raw: any): number | null {
    if (typeof raw === 'number' && !Number.isNaN(raw)) return raw;
    if (typeof raw === 'string') {
        const cleaned = raw.replace(/[₹,\s]/g, '').trim();
        if (!cleaned) return null;
        const parsed = Number(cleaned);
        return Number.isNaN(parsed) ? null : parsed;
    }
    return null;
}

function toTimestamp(raw: any): number | null {
    if (raw instanceof Date) return Number.isNaN(raw.getTime()) ? null : raw.getTime();
    if (typeof raw === 'number' && raw > 100000000) return raw;
    if (typeof raw === 'string') {
        const trimmed = raw.trim();
        if (!trimmed || trimmed === 'N/A' || trimmed === '-') return null;
        const parsed = Date.parse(trimmed);
        return Number.isNaN(parsed) ? null : parsed;
    }
    return null;
}

function compareScalar(actual: any, rule: QueryRule, fieldType: QueryFieldType): boolean {
    const op = rule.operator;
    const rawStr = actual === null || actual === undefined ? '' : String(actual);
    const actualLower = rawStr.toLowerCase().trim();
    const target = (rule.value || '').trim();
    const targetLower = target.toLowerCase();

    if (op === 'is_empty') return actualLower === '' || actualLower === 'n/a' || actualLower === '-';
    if (op === 'is_not_empty') return actualLower !== '' && actualLower !== 'n/a' && actualLower !== '-';
    if (op === 'is_true') return actual === true || actualLower === 'true' || actualLower === '1' || actualLower === 'yes';
    if (op === 'is_false') return actual === false || actualLower === 'false' || actualLower === '0' || actualLower === 'no' || actual === '';

    if (op === 'in_list') {
        const list = targetLower.split(',').map((s) => s.trim()).filter(Boolean);
        return list.some((item) => actualLower === item || actualLower.includes(item));
    }

    if (op === 'regex') {
        try {
            return new RegExp(target, 'i').test(rawStr);
        } catch {
            return false;
        }
    }

    if (fieldType === 'number') {
        const nActual = toNumeric(actual);
        const nVal = toNumeric(target);
        const nTo = toNumeric(rule.valueTo || '');
        if (nActual === null) return false;
        if (op === 'equals') return nVal !== null && nActual === nVal;
        if (op === 'not_equals') return nVal !== null && nActual !== nVal;
        if (op === 'gt') return nVal !== null && nActual > nVal;
        if (op === 'gte') return nVal !== null && nActual >= nVal;
        if (op === 'lt') return nVal !== null && nActual < nVal;
        if (op === 'lte') return nVal !== null && nActual <= nVal;
        if (op === 'between') {
            const minOk = nVal === null || nActual >= nVal;
            const maxOk = nTo === null || nActual <= nTo;
            return minOk && maxOk;
        }
    }

    if (fieldType === 'date') {
        const tActual = toTimestamp(actual);
        const tVal = toTimestamp(target);
        const tTo = toTimestamp(rule.valueTo || '');
        if (op !== 'contains' && tActual !== null) {
            const dayStart = (ts: number) => {
                const d = new Date(ts);
                d.setHours(0, 0, 0, 0);
                return d.getTime();
            };
            const dayEnd = (ts: number) => {
                const d = new Date(ts);
                d.setHours(23, 59, 59, 999);
                return d.getTime();
            };
            if (op === 'equals' && tVal !== null) return tActual >= dayStart(tVal) && tActual <= dayEnd(tVal);
            if (op === 'after' && tVal !== null) return tActual >= dayStart(tVal);
            if (op === 'before' && tVal !== null) return tActual <= dayEnd(tVal);
            if (op === 'between') {
                const startOk = tVal === null || tActual >= dayStart(tVal);
                const endOk = tTo === null || tActual <= dayEnd(tTo);
                return startOk && endOk;
            }
        }
    }

    if (op === 'equals') return actualLower === targetLower;
    if (op === 'not_equals') return actualLower !== targetLower;
    if (op === 'contains') return actualLower.includes(targetLower);
    if (op === 'not_contains') return !actualLower.includes(targetLower);
    if (op === 'starts_with') return actualLower.startsWith(targetLower);
    if (op === 'ends_with') return actualLower.endsWith(targetLower);

    // Fallback numeric comparison if user used gt/lt/between on text field containing numbers
    const fallbackNum = toNumeric(actual);
    const targetNum = toNumeric(target);
    if (fallbackNum !== null && targetNum !== null) {
        if (op === 'gt') return fallbackNum > targetNum;
        if (op === 'gte') return fallbackNum >= targetNum;
        if (op === 'lt') return fallbackNum < targetNum;
        if (op === 'lte') return fallbackNum <= targetNum;
    }

    return false;
}

const NEGATIVE_OPS = new Set<QueryOperator>(['not_contains', 'not_equals']);

export function evaluateRule(
    row: any,
    rule: QueryRule,
    fields: QueryFieldDef[],
    isPinnedFn?: (row: any) => boolean
): boolean {
    if (!isRuleRunnable(rule)) return true;

    const fieldDef = fields.find((f) => f.key === rule.field);
    const fieldType: QueryFieldType = fieldDef?.type || 'text';
    const raw = extractFieldValue(row, rule.field, fields, isPinnedFn);

    if (Array.isArray(raw)) {
        const flat = raw.map((item) => (typeof item === 'object' && item !== null ? JSON.stringify(item) : item));
        if (rule.operator === 'is_empty') return flat.length === 0;
        if (rule.operator === 'is_not_empty') return flat.length > 0;
        if (NEGATIVE_OPS.has(rule.operator)) {
            return flat.every((v) => compareScalar(v, rule, fieldType));
        }
        return flat.some((v) => compareScalar(v, rule, fieldType));
    }

    return compareScalar(raw, rule, fieldType);
}

export function evaluateQueryFilter(
    row: any,
    state: QueryFilterState,
    fields: QueryFieldDef[],
    isPinnedFn?: (row: any) => boolean
): boolean {
    const activeGroups = state.groups
        .map((g) => ({ ...g, rules: g.rules.filter(isRuleRunnable) }))
        .filter((g) => g.rules.length > 0);

    if (activeGroups.length === 0) return true;

    const groupResults = activeGroups.map((group) =>
        group.combinator === 'AND'
            ? group.rules.every((r) => evaluateRule(row, r, fields, isPinnedFn))
            : group.rules.some((r) => evaluateRule(row, r, fields, isPinnedFn))
    );

    return state.rootCombinator === 'AND'
        ? groupResults.every(Boolean)
        : groupResults.some(Boolean);
}

export function formatQueryExpression(state: QueryFilterState, fields: QueryFieldDef[]): string {
    const labelOf = (key: string) => {
        if (key === '__is_pinned') return 'Pinned Row';
        return fields.find((f) => f.key === key)?.label || formatKeyLabel(key);
    };

    const groupStrings = state.groups
        .map((g) => {
            const parts = g.rules
                .filter(isRuleRunnable)
                .map((r) => {
                    const f = labelOf(r.field);
                    if (UNARY_OPERATORS.has(r.operator)) {
                        return `${f} ${OPERATOR_LABELS[r.operator]}`;
                    }
                    if (r.operator === 'between') {
                        return `${f} between "${r.value || '∞'}" & "${r.valueTo || '∞'}"`;
                    }
                    return `${f} ${OPERATOR_LABELS[r.operator]} "${r.value}"`;
                });
            if (parts.length === 0) return '';
            const joined = parts.join(` ${g.combinator} `);
            return parts.length > 1 || state.groups.length > 1 ? `(${joined})` : joined;
        })
        .filter(Boolean);

    return groupStrings.join(` ${state.rootCombinator} `);
}


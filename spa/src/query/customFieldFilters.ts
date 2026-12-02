export type CustomFieldKey = `cf_${number}`;
export type CustomFieldFilter = { operator: string; values: string[] };
export type CustomFieldFilters = Partial<Record<CustomFieldKey, CustomFieldFilter>>;
export type CustomFieldOverrides = Partial<Record<CustomFieldKey, CustomFieldFilter | null>>;
export type GroupBy = 'project' | 'assignee' | CustomFieldKey | null;

export type CustomFieldFilterOption = {
    field: CustomFieldKey;
    name: string;
    type: string;
    operators: { value: string; label: string; requiresValue: boolean }[];
    values?: [label: string, value: string][];
};

export type CustomFieldOptions = {
    filters: CustomFieldFilterOption[];
    groupable: { field: CustomFieldKey; name: string }[];
};

export const isCustomFieldKey = (value: unknown): value is CustomFieldKey =>
    typeof value === 'string' && /^cf_\d+$/.test(value);

export const parseGroupBy = (value: unknown): GroupBy =>
    isCustomFieldKey(value) || value === 'project' || value === 'assignee'
        ? value
        : (value === 'assigned_to' ? 'assignee' : null);

const record = (value: unknown): Record<string, unknown> =>
    value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

export const parseCustomFieldOverrides = (value: unknown): CustomFieldOverrides | undefined => {
    const filters: CustomFieldOverrides = {};
    for (const [field, entry] of Object.entries(record(value))) {
        if (!isCustomFieldKey(field)) continue;
        if (entry === null) {
            filters[field] = null;
            continue;
        }
        const { operator, values } = record(entry);
        if (typeof operator === 'string' && Array.isArray(values) && values.every(item => typeof item === 'string')) {
            filters[field] = { operator, values: [...values] };
        }
    }
    return Object.keys(filters).length ? filters : undefined;
};

export const readCustomFieldOverrides = (params: URLSearchParams): CustomFieldOverrides | undefined => {
    const overrides: CustomFieldOverrides = {};
    for (const field of params.getAll('canvas_without_cf[]')) {
        if (isCustomFieldKey(field)) overrides[field] = null;
    }
    if (params.get('set_filter') === '1') {
        for (const field of [...params.getAll('f[]'), ...params.getAll('f')]) {
            if (!isCustomFieldKey(field)) continue;
            overrides[field] = {
                operator: params.get(`op[${field}]`) ?? '',
                values: [...params.getAll(`v[${field}][]`), ...params.getAll(`v[${field}]`)]
            };
        }
    }
    return Object.keys(overrides).length ? overrides : undefined;
};

export const appendCustomFieldOverrides = (params: URLSearchParams, overrides?: CustomFieldOverrides): void => {
    for (const [field, filter] of Object.entries(overrides ?? {})) {
        if (filter === null) {
            params.append('canvas_without_cf[]', field);
        } else if (filter) {
            params.set('set_filter', '1');
            params.append('f[]', field);
            params.set(`op[${field}]`, filter.operator);
            filter.values.forEach((value) => params.append(`v[${field}][]`, value));
        }
    }
};

export const parseCustomFieldOptions = (value: unknown): CustomFieldOptions => {
    const data = record(value);
    const filters = (Array.isArray(data.filters) ? data.filters : []).flatMap((entry): CustomFieldFilterOption[] => {
        const { field, name, type, operators, values } = record(entry);
        if (!isCustomFieldKey(field) || typeof name !== 'string' || typeof type !== 'string' || !Array.isArray(operators)) return [];
        const parsedOperators = operators.flatMap((entry) => {
            const { value, label, requires_value } = record(entry);
            return typeof value === 'string' && typeof label === 'string'
                ? [{ value, label, requiresValue: requires_value === true }]
                : [];
        });
        return [{
            field, name, type, operators: parsedOperators,
            ...(Array.isArray(values) ? {
                values: values.flatMap((pair): [string, string][] =>
                    Array.isArray(pair) && typeof pair[0] === 'string' && (typeof pair[1] === 'string' || typeof pair[1] === 'number')
                        ? [[pair[0], String(pair[1])]] : [])
            } : {})
        }];
    });
    const groupable = (Array.isArray(data.groupable) ? data.groupable : []).flatMap((entry) => {
        const { field, name } = record(entry);
        return isCustomFieldKey(field) && typeof name === 'string' ? [{ field, name }] : [];
    });
    return { filters, groupable };
};

import { describe, expect, it } from 'vitest';
import { buildIssueQueryParams, readIssueQueryParamsFromUrl, resolveInitialSharedQueryState } from '../utils/queryParams';
import { parseCustomFieldOptions } from './customFieldFilters';
import { cloneProjectState, normalizeQueryContext, parseQueryContextFromUrl, projectStateFromResolvedQueryState, resolvedQueryStateFromProjectState } from './queryStateCodec';

describe('native custom field query state', () => {
    it('round-trips native operators, dynamic users, literal punctuation and query view settings', () => {
        const state = {
            queryId: 34,
            groupBy: 'cf_8' as const,
            visibleColumns: ['subject', 'cf:8', 'cf:9'],
            customFieldOverrides: {
                cf_8: { operator: '=', values: ['me', '5'] },
                cf_9: { operator: '!', values: ['A, B', 'C|D'] },
                cf_10: { operator: '!*', values: [''] },
                cf_11: null
            }
        };
        const encoded = buildIssueQueryParams(state);
        const search = `?${encoded}`;
        expect(encoded.getAll('v[cf_9][]')).toEqual(['A, B', 'C|D']);
        expect(readIssueQueryParamsFromUrl(search)).toMatchObject(state);
        expect(parseQueryContextFromUrl(search)).toMatchObject({ baseQueryId: 34, customFieldOverrides: state.customFieldOverrides });
        expect(resolveInitialSharedQueryState(search).source).toBe('url');

        const storedState = cloneProjectState(projectStateFromResolvedQueryState(state)!);
        expect(resolvedQueryStateFromProjectState(storedState)).toMatchObject(state);
        expect(normalizeQueryContext(JSON.parse(JSON.stringify(storedState.queryContext))).customFieldOverrides).toEqual(state.customFieldOverrides);
    });

    it('preserves explicit custom-filter removal without other parameters', () => {
        const search = '?canvas_without_cf%5B%5D=cf_72';
        expect(resolveInitialSharedQueryState(search)).toMatchObject({
            source: 'url',
            state: { customFieldOverrides: { cf_72: null } }
        });
    });

    it('uses only well-formed server filter descriptions and preserves localized options', () => {
        expect(parseCustomFieldOptions({
            filters: [
                { field: 'cf_4', name: 'Owner', type: 'list_optional', values: [['<< me >>', 'me'], ['Alice', 3]], operators: [
                    { value: '=', label: 'is', requires_value: true },
                    { value: '!*', label: 'none', requires_value: false }
                ] },
                { field: 'id', name: 'Invalid' }
            ],
            groupable: [{ field: 'cf_4', name: 'Owner' }]
        })).toEqual({
            filters: [{ field: 'cf_4', name: 'Owner', type: 'list_optional', values: [['<< me >>', 'me'], ['Alice', '3']], operators: [
                { value: '=', label: 'is', requiresValue: true },
                { value: '!*', label: 'none', requiresValue: false }
            ] }],
            groupable: [{ field: 'cf_4', name: 'Owner' }]
        });
    });
});

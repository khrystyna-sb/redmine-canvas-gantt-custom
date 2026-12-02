import { expect, test } from '@playwright/test';
import { defaultMockData, setupMockApp, waitForInitialRender } from './support/mockApp';

test('applies native custom filters and restores the filter and grouping from a direct URL', async ({ page }) => {
    await setupMockApp(page);
    await page.route('**/canvas_gantt/data.json**', async route => {
        const params = new URL(route.request().url()).searchParams;
        const filter = params.has('op[cf_6]')
            ? { cf_6: { operator: params.get('op[cf_6]'), values: params.getAll('v[cf_6][]') } }
            : {};
        const filtered = Boolean(filter.cf_6);
        const tasks = defaultMockData.tasks.slice(0, filtered ? 1 : 2).map(task => ({
            ...task,
            custom_field_display: { '6': [['3', 'Alice']] }
        }));
        await route.fulfill({ json: {
            ...defaultMockData,
            tasks,
            custom_fields: [{ id: 6, name: 'Owner', field_format: 'user', is_required: false }],
            custom_field_options: {
                filters: [{ field: 'cf_6', name: 'Owner', type: 'list_optional', values: [['<< me >>', 'me'], ['Alice', '3']], operators: [
                    { value: '=', label: 'is', requires_value: true },
                    { value: '!*', label: 'none', requires_value: false }
                ] }],
                groupable: [{ field: 'cf_6', name: 'Owner' }]
            },
            initial_state: {
                group_by: params.get('group_by'),
                group_by_project: !params.has('group_by'),
                custom_filters: filter
            },
            query_context: { explicit_overrides: {}, custom_filter_overrides: filter }
        } });
    });
    await waitForInitialRender(page);

    await page.getByTestId('query-menu-button').click();
    await page.getByLabel('Add custom field filter').selectOption('cf_6');
    await page.getByLabel('Owner · Value').selectOption(['me', '3']);
    await page.getByRole('button', { name: 'Apply', exact: true }).click();
    await expect.poll(() => new URL(page.url()).searchParams.getAll('v[cf_6][]')).toEqual(['me', '3']);
    await expect(page.getByText(defaultMockData.tasks[1].subject, { exact: true })).toHaveCount(0);

    await page.getByLabel('Group by custom field').selectOption('cf_6');
    await expect.poll(() => new URL(page.url()).searchParams.get('group_by')).toBe('cf_6');

    // Restore from the URL after removing browser preferences.
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.getByTestId('query-menu-button').click();
    await expect(page.getByLabel('Owner · Value')).toHaveValues(['me', '3']);
    await expect(page.getByLabel('Group by custom field')).toHaveValue('cf_6');
});

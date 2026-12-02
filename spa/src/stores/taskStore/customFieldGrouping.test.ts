import { describe, expect, it } from 'vitest';
import type { Task } from '../../types';
import { applyFilters } from './filters';
import { buildLayout } from './layout';

const task = (id: string, properties: Partial<Task> = {}): Task => ({
    id, subject: id, statusId: 1, ratioDone: 0, lockVersion: 0, editable: true, rowIndex: 0, hasChildren: false, ...properties
});

describe('custom field grouping and context rows', () => {
    it('groups equal multi-value sets once, retains same-group hierarchy, and displays an empty group', () => {
        const a = task('a', { customFieldDisplay: { '6': [['4', 'Alice'], ['2', 'Bob']] } });
        const b = task('b', { parentId: 'a', customFieldDisplay: { '6': [['2', 'Bob'], ['4', 'Alice']] } });
        const c = task('c');
        const input = [a, b, c];
        const result = buildLayout(input, [], [], false, false, false, false, {}, {}, {}, [], [], null,
            input, [{ id: 6, name: 'Owner', fieldFormat: 'list', isRequired: false }], [], 'cf_6');
        expect(result.tasks.map(task => task.id)).toEqual(['a', 'b', 'c']);
        expect(result.layoutRows.filter(row => row.type === 'header').map(row => row.projectName)).toEqual(['Alice, Bob', '(Empty)']);
        expect(result.tasks.map(task => task.indentLevel)).toEqual([0, 1, 0]);
    });

    it('never treats a server-supplied contextual parent as a quick-filter match', () => {
        const parent = task('parent', { isQueryContextOnly: true });
        const child = task('child', { parentId: parent.id });
        expect(applyFilters([parent, child], '', [], [], [], []).map(task => task.isContextOnly)).toEqual([true, false]);
        expect(applyFilters([parent, child], 'child', [], [], [], []).map(task => task.isContextOnly)).toEqual([true, false]);
        expect(applyFilters([parent, child], 'parent', [], [], [], [])).toEqual([]);
    });
});

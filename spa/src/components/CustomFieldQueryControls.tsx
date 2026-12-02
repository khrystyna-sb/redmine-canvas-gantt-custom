import { useState } from 'react';
import { designTokens } from '../styles/designTokens';
import { i18n } from '../utils/i18n';
import { useTaskStore } from '../stores/TaskStore';
import { useUIStore } from '../stores/UIStore';
import { isCustomFieldKey, type CustomFieldFilters } from '../query/customFieldFilters';

export function CustomFieldQueryControls() {
    const { customFilters, customFieldOptions, groupByCustomField, setGroupByCustomField, applyCustomFieldFilters, queryContext } = useTaskStore();
    const [draft, setDraft] = useState<CustomFieldFilters>(customFilters);
    const [applying, setApplying] = useState(false);
    const { filters, groupable } = customFieldOptions;
    const rows = filters.filter(option => draft[option.field]);
    const remaining = filters.filter(option => !draft[option.field]);
    const changed = JSON.stringify(draft) !== JSON.stringify(customFilters);
    const hasUnavailableOverride = Object.keys(queryContext.customFieldOverrides ?? {}).some(
        field => !filters.some(option => option.field === field)
    );
    if (!filters.length && !groupable.length && !hasUnavailableOverride) return null;

    const label = (key: string, fallback: string) => i18n.t(key) || fallback;
    const hasMissingValues = rows.some(option => {
        const filter = draft[option.field];
        const operator = option.operators.find(operator => operator.value === filter?.operator);
        const count = filter?.operator === '><' ? 2 : 1;
        return !operator || (operator.requiresValue && (filter!.values.length < count || filter!.values.slice(0, count).some(value => !value.trim())));
    });
    const submit = async () => {
        setApplying(true);
        try {
            await applyCustomFieldFilters(draft);
        } catch {
            useUIStore.getState().addNotification(label('label_custom_field_apply_failed', 'Could not apply custom field filters'), 'error');
        } finally {
            setApplying(false);
        }
    };

    return (
        <section style={{ borderTop: `1px solid ${designTokens.borderSubtle}`, marginTop: 8, paddingTop: 8, display: 'grid', gap: 8 }}>
            {(filters.length > 0 || hasUnavailableOverride) && (
                <>
                    <strong>{label('label_custom_field_filters', 'Custom field filters')}</strong>
                    {rows.map(option => {
                        const current = draft[option.field]!;
                        const operator = option.operators.find(operator => operator.value === current.operator);
                        const operatorLabel = label('label_custom_field_operator', 'Operator');
                        const valueLabel = label('label_custom_field_filter_value', 'Value');
                        const updateValues = (values: string[]) => setDraft({ ...draft, [option.field]: { ...current, values } });
                        const available = new Set(option.values?.map(([, value]) => value));
                        return (
                            <div key={option.field} style={{ display: 'grid', gap: 4 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                                    <span>{option.name}</span>
                                    <button type="button" disabled={applying} aria-label={`${label('label_custom_field_remove', 'Remove filter')} · ${option.name}`} onClick={() => {
                                        const next = { ...draft };
                                        delete next[option.field];
                                        setDraft(next);
                                    }}>×</button>
                                </div>
                                <select aria-label={`${option.name} · ${operatorLabel}`} disabled={applying} value={current.operator} onChange={event => {
                                    setDraft({ ...draft, [option.field]: { operator: event.target.value, values: current.values } });
                                }}>
                                    {!operator && <option value={current.operator}>{label('label_custom_field_unavailable_value', 'Unavailable')}</option>}
                                    {option.operators.map(operator => <option key={operator.value} value={operator.value}>{operator.label}</option>)}
                                </select>
                                {operator?.requiresValue && option.values && (
                                    <select multiple size={Math.min(Math.max(option.values.length, 2), 4)} disabled={applying}
                                        aria-label={`${option.name} · ${valueLabel}`} value={current.values}
                                        onChange={event => updateValues(Array.from(event.target.selectedOptions, option => option.value))}>
                                        {option.values.map(([name, value]) => <option key={value} value={value}>{name}</option>)}
                                        {current.values.filter(value => value && !available.has(value)).map(value =>
                                            <option key={value} value={value}>{label('label_custom_field_unavailable_value', 'Unavailable')}</option>
                                        )}
                                    </select>
                                )}
                                {operator?.requiresValue && !option.values && Array.from({ length: current.operator === '><' ? 2 : 1 }, (_, index) => {
                                    const type = option.type.startsWith('date')
                                        ? (current.operator.includes('t') ? 'number' : 'date')
                                        : 'text';
                                    return (
                                        <input key={index} aria-label={`${option.name} · ${valueLabel} ${index + 1}`}
                                            type={type} min={type === 'number' ? 0 : undefined} disabled={applying} value={current.values[index] ?? ''}
                                            onChange={event => {
                                                const values = [...current.values];
                                                values[index] = event.target.value;
                                                updateValues(values);
                                            }} />
                                    );
                                })}
                            </div>
                        );
                    })}
                    <div style={{ display: 'flex', gap: 6 }}>
                        {remaining.length > 0 && (
                            <select aria-label={label('label_custom_field_add_filter', 'Add custom field filter')} disabled={applying} value=""
                                onChange={event => {
                                    const option = remaining.find(option => option.field === event.target.value);
                                    const first = option?.operators[0];
                                    if (option && first) setDraft({ ...draft, [option.field]: { operator: first.value, values: [] } });
                                }}>
                                <option value="">{label('label_custom_field_add_filter', 'Add custom field filter')}</option>
                                {remaining.map(option => <option key={option.field} value={option.field}>{option.name}</option>)}
                            </select>
                        )}
                        <button type="button" onClick={() => void submit()} disabled={applying || hasMissingValues || (!changed && !hasUnavailableOverride)}>
                            {label('label_custom_field_apply', 'Apply')}
                        </button>
                    </div>
                </>
            )}
            {groupable.length > 0 && (
                <label style={{ display: 'grid', gap: 4 }}>
                    {label('label_custom_field_grouping', 'Group by custom field')}
                    <select value={groupByCustomField ?? ''} onChange={event => {
                        const value = event.target.value;
                        setGroupByCustomField(isCustomFieldKey(value) ? value : null);
                    }}>
                        <option value="">{label('label_custom_field_group_none', 'No custom grouping')}</option>
                        {groupable.map(option => <option key={option.field} value={option.field}>{option.name}</option>)}
                    </select>
                </label>
            )}
        </section>
    );
}

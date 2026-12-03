import { LayoutEngine } from '../engines/LayoutEngine';
import { designTokens } from '../styles/designTokens';
import type { LayoutRow, Viewport } from '../types';
import { formatDateOnly } from '../utils/dateOnly';
import { buildRedmineUrl } from '../utils/redmineUrl';

type Props = {
    rows: LayoutRow[];
    viewport: Viewport;
};

export function ReleaseMilestones({ rows, viewport }: Props) {
    const [startRow, endRow] = LayoutEngine.getVisibleRowRange(viewport, rows.length);
    const compact = viewport.rowHeight < 28;
    const markerSize = compact ? 7 : 12;

    return rows.slice(startRow, endRow + 1).map(row => {
        if (row.type !== 'version' || !row.release) return null;

        const { date, projectName, status } = row.release;
        const label = formatDateOnly(date);
        const x = LayoutEngine.calendarDateToX(LayoutEngine.snapDate(date), viewport, 'end') - viewport.scrollX;
        if (!label || x < 0 || x >= viewport.width) return null;

        const hasTaskRange = row.startDate !== undefined && row.dueDate !== undefined;
        const rowCenter = hasTaskRange ? viewport.rowHeight / 4 : viewport.rowHeight / 2;
        const details = [row.name, projectName, label, status].filter(Boolean).join(' · ');
        return (
            <a
                key={row.id}
                href={buildRedmineUrl(`/versions/${encodeURIComponent(row.versionId)}`)}
                title={details}
                aria-label={details}
                draggable={false}
                data-release-milestone
                style={{
                    position: 'absolute',
                    zIndex: 5,
                    left: x - markerSize / 2,
                    top: row.rowIndex * viewport.rowHeight - viewport.scrollY + rowCenter,
                    transform: 'translateY(-50%)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: compact ? 4 : 6,
                    whiteSpace: 'nowrap',
                    color: designTokens.brandPrimaryStrong,
                    textDecoration: 'none',
                    fontSize: compact ? 10 : 12,
                    fontWeight: 600,
                    fontVariantNumeric: 'tabular-nums',
                    lineHeight: compact ? '10px' : '16px'
                }}
            >
                <span aria-hidden="true" style={{
                    display: 'inline-block',
                    width: markerSize,
                    height: markerSize,
                    background: 'currentColor',
                    transform: 'rotate(45deg) scale(0.9)'
                }} />
                <span style={{ background: designTokens.controlActiveBg, borderRadius: 3, paddingInline: 4 }}>
                    {label}
                </span>
            </a>
        );
    });
}

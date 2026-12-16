import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Icon, IconButton, Popover, Select, SliderPanel, TextButton } from '@freshworks/dew-components';

/** One cell of the work items table. A cell that is more than text carries its plain text for sorting, filtering and Export. */
export type SheetCell = string | { text: string; node: ReactNode };
export interface SheetSpec {
  title: string;
  desc: string;
  chips: [string, number][];
  head: string[];
  rows: SheetCell[][];
}

const cellText = (cell: SheetCell) => (typeof cell === 'string' ? cell : cell.text);
const cellNode = (cell: SheetCell) => (typeof cell === 'string' ? cell : cell.node);

const SIZES = [10, 20, 50];
const ALL = { value: '', label: 'All' };

/** The build's `tje`: page numbers with gaps. */
function pageList(current: number, total: number): (number | null)[] {
  if (total <= 9) return Array.from({ length: total }, (_, i) => i + 1);
  const set = new Set([1, 2, total - 1, total, current - 1, current, current + 1].filter((n) => n >= 1 && n <= total));
  const out: (number | null)[] = [];
  Array.from(set).sort((a, b) => a - b).forEach((n, i, all) => {
    if (i && n - all[i - 1]! > 1) out.push(null);
    out.push(n);
  });
  return out;
}

const csv = (head: string[], rows: string[][]) => [head, ...rows].map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n');

/**
 * The slider that opens when a box, a path or a heat cell is clicked: the work items behind the number, with sort, a filter,
 * Export to CSV and paging. Rendered with `spec` null while closed.
 */
export function WorkSheet({ spec, asOf, onClose }: { spec: SheetSpec | null; asOf: string; onClose: () => void }) {
  const [sort, setSort] = useState<{ c: number; d: 'asc' | 'desc' } | null>(null);
  const [fcol, setFcol] = useState(-1);
  const [fval, setFval] = useState('');
  const [size, setSize] = useState(20);
  const [page, setPage] = useState(1);
  const [filterOpen, setFilterOpen] = useState(false);

  useEffect(() => { setSort(null); setFcol(-1); setFval(''); setPage(1); }, [spec]);

  const text = useMemo(() => (spec ? spec.rows.map((row) => row.map(cellText)) : []), [spec]);
  const order = useMemo(() => {
    let list = text.map((_, i) => i);
    if (fcol >= 0 && fval) list = list.filter((i) => text[i]![fcol] === fval);
    if (sort) list = [...list].sort((a, b) => text[a]![sort.c]!.localeCompare(text[b]![sort.c]!, undefined, { numeric: true }) * (sort.d === 'asc' ? 1 : -1));
    return list;
  }, [text, fcol, fval, sort]);

  if (!spec) return null;
  const total = order.length;
  const pages = Math.max(1, Math.ceil(total / size));
  const at = Math.min(page, pages);
  const from = total ? (at - 1) * size + 1 : 0;
  const to = Math.min(total, at * size);
  const columnOptions = [{ value: '-1', label: 'None' }, ...spec.head.map((h, i) => ({ value: String(i), label: h })).filter((_, i) => i > 0)];
  const valueOptions = fcol >= 0 ? [ALL, ...Array.from(new Set(text.map((r) => r[fcol]!))).sort().map((v) => ({ value: v, label: v }))] : [ALL];

  const sortBy = (c: number) => {
    setSort((prev) => (prev?.c === c ? (prev.d === 'asc' ? { c, d: 'desc' } : null) : { c, d: 'asc' }));
    setPage(1);
  };
  const exportCsv = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv(spec.head, order.map((i) => text[i]!))], { type: 'text/csv' }));
    a.download = `${spec.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <SliderPanel open onOpenChange={(next) => { if (!next) onClose(); }}>
      <SliderPanel.Content size="xlarge" placement="right" portalTarget={document.body} onClose={onClose} aria-label={spec.title}>
        <SliderPanel.Content.Body className="mon-sheet-root">
          <div className="lp-ops">
            <div className="lp-ops-h">
              <div>
                <h2>{spec.title}</h2>
                <p>{spec.desc} Data as of {asOf}.</p>
              </div>
              <IconButton size="mini" iconName="CrossMedium" aria-label="Close" onClick={onClose} />
            </div>
            <div className="lp-sheet-chips">
              {spec.chips.map(([label, n]) => <span key={label}><b className="num">{n}</b> {label}</span>)}
            </div>
            <div className="lp-ops-bar">
              <span className="lp-ops-metric">Metric: <b>{spec.title}</b></span>
              <Popover open={filterOpen} onOpenChange={setFilterOpen} placement="bottom-start" showArrow={false} mainAxisDistance={8}>
                <Popover.Trigger asChild>
                  <TextButton variant="secondary" type="button" aria-haspopup="dialog" aria-expanded={filterOpen}>{`Filter${fcol >= 0 && fval ? ' (1)' : ''}`}</TextButton>
                </Popover.Trigger>
                <Popover.Content>
                  <div className="lp-fpop">
                    <span className="lp-gby-f">
                      <label htmlFor="lp-fcol">Column</label>
                      <Select id="lp-fcol" options={columnOptions} value={columnOptions.find((o) => o.value === String(fcol)) ?? columnOptions[0]!} onValueChange={(o) => { if (o) { setFcol(Number(o.value)); setFval(''); setPage(1); } }} />
                    </span>
                    {fcol >= 0 ? (
                      <span className="lp-gby-f">
                        <label htmlFor="lp-fval">Value</label>
                        <Select id="lp-fval" options={valueOptions} value={valueOptions.find((o) => o.value === fval) ?? ALL} onValueChange={(o) => { if (o) { setFval(String(o.value)); setPage(1); } }} />
                      </span>
                    ) : null}
                  </div>
                </Popover.Content>
              </Popover>
              <span className="lp-tbar-sp" />
              <TextButton variant="secondary" type="button" onClick={exportCsv} disabled={!total}><Icon name="Export" size="sm" />Export</TextButton>
            </div>
            {total ? (
              <div className="lp-ops-tw">
                <table className="lp-ops-t">
                  <thead>
                    <tr>
                      {spec.head.map((h, c) => (
                        <th key={h} scope="col" aria-sort={sort?.c === c ? (sort.d === 'asc' ? 'ascending' : 'descending') : 'none'}>
                          <button type="button" onClick={() => sortBy(c)}>
                            {h}
                            <Icon name={sort?.c === c ? (sort.d === 'asc' ? 'Sort' : 'Actions/SortReverse') : 'Sorting'} size="sm" color="currentColor" />
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {order.slice((at - 1) * size, at * size).map((i) => (
                      <tr key={i}>{spec.rows[i]!.map((cell, c) => <td key={c}>{cellNode(cell)}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="lp-sheet-empty">{spec.rows.length ? 'No work items match this filter.' : 'Nothing here in this period.'}</p>}
            <div className="lp-ops-foot">
              <nav className="lp-ops-pg" aria-label="Pages">
                <button type="button" className="lp-ops-step" onClick={() => setPage(at - 1)} disabled={at <= 1}><Icon name="ChevronLeft" size="sm" color="currentColor" />Previous</button>
                {pageList(at, pages).map((n, i) => (n === null
                  ? <span key={`g${i}`} className="lp-ops-gap">{'…'}</span>
                  : <button key={n} type="button" className={`lp-ops-pn num${n === at ? ' is-on' : ''}`} aria-current={n === at ? 'page' : undefined} onClick={() => setPage(n)}>{n}</button>))}
                <button type="button" className="lp-ops-step" onClick={() => setPage(at + 1)} disabled={at >= pages}>Next<Icon name="ChevronRight" size="sm" color="currentColor" /></button>
              </nav>
              <span className="lp-ops-size">
                Showing
                <select aria-label="Rows per page" value={size} onChange={(event) => { setSize(Number(event.target.value)); setPage(1); }}>
                  {SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
                / page
              </span>
              <span className="lp-ops-range num">{from}-{to} of {total}</span>
            </div>
          </div>
        </SliderPanel.Content.Body>
      </SliderPanel.Content>
    </SliderPanel>
  );
}

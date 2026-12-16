import { isValidElement, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Icon, IconButton, Popover, Select, TextButton } from '@freshworks/dew-components'
import { Sheet } from '../../../../../onboarding/shell/Sheet'
import { Portal } from '../../ui/kit'

/** What a number on the Dashboard is made of: a title, a definition, a few counts and the rows. */
export interface SheetSpec { title: string; desc: string; chips: [string, number][]; head: string[]; rows: ReactNode[][] }

const SIZES = [10, 20, 50]
type Dir = 'asc' | 'desc'
type Opt = { value: string; label: string }
const ALL: Opt = { value: '', label: 'All' }

/** Plain text of a cell, so rows can be sorted, filtered and exported whatever they render. */
const txt = (n: ReactNode): string => {
  if (n == null || typeof n === 'boolean') return ''
  if (typeof n === 'string' || typeof n === 'number') return String(n)
  if (Array.isArray(n)) return n.map(txt).join('')
  if (isValidElement<{ children?: ReactNode }>(n)) return txt(n.props.children)
  return ''
}
/** Page numbers with gaps: 1 2 3 4 5 … 30 31 32 33 34. */
const pages = (cur: number, last: number): (number | null)[] => {
  if (last <= 9) return Array.from({ length: last }, (_, i) => i + 1)
  const set = new Set([1, 2, last - 1, last, cur - 1, cur, cur + 1].filter((x) => x >= 1 && x <= last))
  const out: (number | null)[] = []
  Array.from(set).sort((a, b) => a - b).forEach((x, i, a) => { if (i && x - a[i - 1] > 1) out.push(null); out.push(x) })
  return out
}
const csv = (head: string[], rows: string[][]) => [head, ...rows].map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n')

/**
 * The work items behind a number, in a centered modal (Escape, focus trap and focus return come from `Sheet`),
 * laid out like the Ticket Operations table: title, a toolbar (metric, Filter, Export), a table with sortable
 * headers and a footer with pages and a page size.
 * It renders in a portal inside its own `.pf` wrapper: the Monitor body is a size container, which would
 * otherwise pin the fixed backdrop to the body instead of the window.
 */
export function ItemsSheet({ spec, asOf, window: win, path, onClose }: { spec: SheetSpec | null; asOf: string; window?: string; path?: string; onClose: () => void }) {
  const [sort, setSort] = useState<{ c: number; d: Dir } | null>(null)
  const [fc, setFc] = useState(-1)
  const [fv, setFv] = useState('')
  const [size, setSize] = useState(20)
  const [page, setPage] = useState(1)
  useEffect(() => { setSort(null); setFc(-1); setFv(''); setPage(1) }, [spec])

  const text = useMemo(() => (spec ? spec.rows.map((r) => r.map(txt)) : []), [spec])
  const view = useMemo(() => {
    let idx = text.map((_, i) => i)
    if (fc >= 0 && fv) idx = idx.filter((i) => text[i][fc] === fv)
    if (sort) idx = [...idx].sort((a, b) => text[a][sort.c].localeCompare(text[b][sort.c], undefined, { numeric: true }) * (sort.d === 'asc' ? 1 : -1))
    return idx
  }, [text, fc, fv, sort])
  if (!spec) return <Portal><div className="pf pf-monitor lp-sheet-root"><Sheet modal open={false} onClose={onClose} label="Work items">{null}</Sheet></div></Portal>

  const n = view.length, last = Math.max(1, Math.ceil(n / size)), cur = Math.min(page, last)
  const from = n ? (cur - 1) * size + 1 : 0, to = Math.min(n, cur * size)
  const colOpts: Opt[] = [{ value: '-1', label: 'None' }, ...spec.head.map((h, i) => ({ value: String(i), label: h })).filter((_, i) => i > 0)]
  const vals = fc >= 0 ? Array.from(new Set(text.map((r) => r[fc]))).sort() : []
  const valOpts: Opt[] = [ALL, ...vals.map((v) => ({ value: v, label: v }))]
  const toggle = (c: number) => { setSort((s) => (s?.c === c ? (s.d === 'asc' ? { c, d: 'desc' } : null) : { c, d: 'asc' })); setPage(1) }
  const exportCsv = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv(spec.head, view.map((i) => text[i]))], { type: 'text/csv' }))
    a.download = `${spec.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.csv`
    a.click(); URL.revokeObjectURL(a.href)
  }

  return (
    <Portal><div className="pf pf-monitor lp-sheet-root">
    <Sheet modal open onClose={onClose} label={spec.title}>
      <div className="lp-ops">
        <div className="lp-ops-h">
          <div><h2>{spec.title}</h2><p>{spec.desc}</p><p className="lp-ops-scope">{win ? <>Work items raised {win} · </> : null}{path && path !== 'All' ? <>Path: {path} · </> : null}Data as of {asOf}</p></div>
          <IconButton size="mini" iconName="CrossMedium" aria-label="Close" onClick={onClose} />
        </div>
        <div className="lp-ops-bar">
          <span className="lp-ops-metric">Metric: <b>{spec.title}</b></span>
          <Popover mode="click" placement="bottom-start">
            <Popover.Trigger asChild>
              <TextButton variant="secondary" size="default" type="button" prefixIcon="Filter" active={fc >= 0 && !!fv}>Filter{fc >= 0 && fv ? ' (1)' : ''}</TextButton>
            </Popover.Trigger>
            <Popover.Content>
              <div className="lp-fpop">
                <span className="lp-gby-f"><label htmlFor="lp-fcol">Column</label><Select<Opt> id="lp-fcol" options={colOpts} value={colOpts.find((o) => o.value === String(fc))!} onValueChange={(o) => { if (o) { setFc(Number(o.value)); setFv(''); setPage(1) } }} /></span>
                {fc >= 0 ? <span className="lp-gby-f"><label htmlFor="lp-fval">Value</label><Select<Opt> id="lp-fval" options={valOpts} value={valOpts.find((o) => o.value === fv) ?? ALL} onValueChange={(o) => { if (o) { setFv(o.value); setPage(1) } }} /></span> : null}
              </div>
            </Popover.Content>
          </Popover>
          <span className="lp-tbar-sp" />
          <TextButton variant="secondary" size="default" type="button" prefixIcon="Export" onClick={exportCsv} disabled={!n}>Export</TextButton>
        </div>
        {n ? (
          <div className="lp-ops-tw">
            <table className="lp-ops-t">
              <thead>
                <tr>{spec.head.map((h, c) => (
                  <th key={h} scope="col" aria-sort={sort?.c === c ? (sort.d === 'asc' ? 'ascending' : 'descending') : 'none'}>
                    <button type="button" onClick={() => toggle(c)}>{h}<Icon name={sort?.c === c ? (sort.d === 'asc' ? 'Sort' : 'Actions/SortReverse') : 'Sorting'} size="sm" color="currentColor" /></button>
                  </th>
                ))}</tr>
              </thead>
              <tbody>{view.slice((cur - 1) * size, cur * size).map((i) => <tr key={i}>{spec.rows[i].map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
            </table>
          </div>
        ) : <p className="lp-sheet-empty">{spec.rows.length ? 'No work items match this filter.' : 'Nothing here in this period.'}</p>}
        <div className="lp-ops-foot">
          <nav className="lp-ops-pg" aria-label="Pages">
            <button type="button" className="lp-ops-step" onClick={() => setPage(cur - 1)} disabled={cur <= 1}><Icon name="ChevronLeft" size="sm" color="currentColor" />Previous</button>
            {pages(cur, last).map((x, i) => x === null ? <span key={`g${i}`} className="lp-ops-gap">…</span>
              : <button key={x} type="button" className={`lp-ops-pn num${x === cur ? ' is-on' : ''}`} aria-current={x === cur ? 'page' : undefined} onClick={() => setPage(x)}>{x}</button>)}
            <button type="button" className="lp-ops-step" onClick={() => setPage(cur + 1)} disabled={cur >= last}>Next<Icon name="ChevronRight" size="sm" color="currentColor" /></button>
          </nav>
          <span className="lp-ops-size">Showing
            <select aria-label="Rows per page" value={size} onChange={(e) => { setSize(Number(e.target.value)); setPage(1) }}>{SIZES.map((s) => <option key={s} value={s}>{s}</option>)}</select>
            / page</span>
          <span className="lp-ops-range num">{from}-{to} of {n}</span>
        </div>
      </div>
    </Sheet>
    </div></Portal>
  )
}

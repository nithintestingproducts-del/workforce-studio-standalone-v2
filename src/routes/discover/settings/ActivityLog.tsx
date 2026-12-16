import { useMemo, useState } from 'react';
import { Pagination, Table, type ColumnDef } from '@freshworks/dew-components';
import { Page, PageHeader } from '../../../components/ui/PageHeader';
import { StatusTag } from '../../../components/ui/StatusTag';
import { useAdoption, type AdoptLogEntry } from '../../../lib/studio/adoption';
import './settings.css';
import './ai-preferences.css';

/*
  The activity log for AI preferences: who changed what, from where, and what it was before. Your own changes come first, then example history.
  Ported from the optinoptout_v3 build.
*/

const PEOPLE: [string, string][] = [['Alex Tom', '13.234.188.23'], ['Jamie Silva', '10.0.0.254'], ['Carter Singh', '172.16.0.100'], ['Layla Kapoor', '192.168.1.1']];
const DAYS = ['17 Sep', '23 Oct', '24 Oct', '22 Oct', '05 Nov', '11 Nov', '14 Nov', '19 Nov'];
const EXAMPLE: AdoptLogEntry[] = Array.from({ length: 64 }, (_, i) => {
  const [by, ip] = PEOPLE[i % PEOPLE.length]!;
  const on = i % 3 === 0;
  return { id: i + 1, by, ip, at: `${DAYS[i % DAYS.length]} at ${String(1 + ((i * 7) % 11)).padStart(2, '0')}:${String((i * 13) % 60).padStart(2, '0')} ${i % 2 ? 'PM' : 'AM'}`, previous: !on, next: on };
});

const value = (on: boolean) => <StatusTag variant={on ? 'green' : 'red'}>{on ? 'Enabled' : 'Disabled'}</StatusTag>;
const COLUMNS: ColumnDef<AdoptLogEntry>[] = [
  { id: 'by', header: 'Performed by', cell: ({ row }) => <span className="aip-by"><b>{row.original.by}</b><small>{row.original.at} | {row.original.ip}</small></span> },
  { id: 'pref', header: 'Preference', cell: () => 'Synthetic data' },
  { id: 'prev', header: 'Previous value', cell: ({ row }) => value(row.original.previous) },
  { id: 'next', header: 'New value', cell: ({ row }) => value(row.original.next) },
];

export default function ActivityLog() {
  const { log } = useAdoption();
  const rows = useMemo(() => [...log, ...EXAMPLE], [log]);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const pages = Math.max(1, Math.ceil(rows.length / perPage));
  const at = Math.min(page, pages);
  const shown = rows.slice((at - 1) * perPage, at * perPage);
  return (
    <Page header={<PageHeader title="Activity log" lede="Track and monitor configuration changes made across AI preferences." />}>
      <div className="aip-table"><Table data={shown} columns={COLUMNS} skipPagination enableSorting={false} /></div>
      <div className="aip-pager">
        <Pagination totalPages={pages} currentPage={at} onPageChange={setPage} showPerPageSelector perPage={perPage} perPageOptions={[10, 20, 30]} onPerPageChange={(n) => { setPerPage(n); setPage(1); }} perPageLabel={(n) => `Showing ${n} / page`} />
      </div>
    </Page>
  );
}

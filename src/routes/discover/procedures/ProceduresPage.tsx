import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HorizontalTabs, Icon, IconButton, Menu, Search, Tag, TextButton, type IconName } from '@freshworks/dew-components';
import { PAGE_SUB, workerById, type WorkerId } from '../../../lib/studio';
import { Page, PageHeader } from '../../../components/ui/PageHeader';
import { useNote } from '../rollout/useNote';
import { TryButton } from '../try/TryPane';
import { deleteProcedure, duplicateProcedure, proceduresFor, useProcedureState } from './store';
import { Pill } from './Pill';
import { outcomeName } from '../jobs/jobGrants';
import { editProcedurePath, newProcedurePath } from './paths';
import { textOf, type Procedure } from './model';
import './procedures.css';
import { TruncText } from '../../../components/ui/TruncText';

/** Every procedure wears the same icon, the one the Procedures menu item uses: it marks the kind of thing, not which one it is. */
const PROCEDURE_ICON: IconName = 'Tasks';

type Filter = 'all' | 'live' | 'draft';

/** One procedure as a row, the same as a row in Improve: what it is and what it is for on the left, its pills, then a menu and one button. On hover the row lifts and the button turns blue. */
function SopRow({ procedure, onOpen, onDuplicate, onDelete }: { procedure: Procedure; onOpen: () => void; onDuplicate: () => void; onDelete: () => void }) {
  const [hot, setHot] = useState(false);
  const about = procedure.trigger || textOf(procedure.blocks[0] && 'html' in procedure.blocks[0] ? procedure.blocks[0].html : '');
  return (
    <li className="pr-sop" onMouseEnter={() => setHot(true)} onMouseLeave={() => setHot(false)} onFocus={() => setHot(true)} onBlur={() => setHot(false)}>
      <span className="pr-sop-ic" aria-hidden="true"><Icon name={PROCEDURE_ICON} size="md" color="currentColor" /></span>
      <button type="button" className="pr-sop-main" onClick={onOpen} aria-label={`Open ${procedure.name}`}>
        <TruncText as="b" text={procedure.name} />
        <TruncText as="small" text={about} />
      </button>
      <Tag variant="normal" iconName="CompanyBreifcase">{procedure.job === 'All jobs' || procedure.job === 'Custom' ? 'All jobs' : outcomeName(procedure.job)}</Tag>
      <span className="pr-badges">
        {/* One pill: Live, or Draft while it is not live. */}
        <Pill kind={procedure.status === 'active' ? 'active' : 'draft'} />
      </span>
      <span className="pr-sop-acts">
        <TextButton variant={hot ? 'primary' : 'secondary'} size="mini" type="button" onClick={onOpen}>Open</TextButton>
        <Menu
          aria-label={`Actions for ${procedure.name}`}
          positioner={{ side: 'bottom', align: 'end', sideOffset: 4 }}
          options={[{ value: 'open', label: 'Open', prefixIcon: 'Edit' as const }, { value: 'dup', label: 'Duplicate', prefixIcon: 'Copy' as const }, { value: 'del', label: 'Delete', prefixIcon: 'Delete' as const }]}
          onClick={(option) => { if (option.value === 'open') onOpen(); else if (option.value === 'dup') onDuplicate(); else onDelete(); }}
          slots={{ trigger: <IconButton size="mini" iconName="MoreVertical" aria-label={`Actions for ${procedure.name}`} /> }}
        />
      </span>
    </li>
  );
}

/**
 * The Procedures page, in place of Jobs: the procedures the worker follows as rows, laid out like Improve's, each with a name and what it is for. The defaults cannot be
 * deleted; the rest are yours. Pills on top filter by Default, Custom or Draft, and New skill is the one way to add.
 */
export function ProceduresPage({ worker }: { worker: WorkerId }) {
  const navigate = useNavigate();
  useProcedureState();
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const { note, toast } = useNote();
  const info = workerById(worker);
  const all = proceduresFor(worker);

  const isDraft = (p: Procedure) => p.status === 'draft';
  const isLive = (p: Procedure) => p.status === 'active';
  const counts: Record<Filter, number> = { all: all.length, live: all.filter(isLive).length, draft: all.filter(isDraft).length };
  const q = query.trim().toLowerCase();
  const shown = useMemo(
    () => all.filter((p) => (filter === 'all' || (filter === 'draft' ? isDraft(p) : isLive(p))) && (!q || `${p.name} ${p.trigger}`.toLowerCase().includes(q))),
    [all, filter, q], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const open = (p: Procedure) => navigate(editProcedurePath(worker, p.id));
  const duplicate = (p: Procedure) => { const id = duplicateProcedure(p.id); if (id) { note(`Duplicated. Your copy of ${p.name} is a draft.`); navigate(editProcedurePath(worker, id)); } };
  const remove = (p: Procedure) => { deleteProcedure(p.id); note(`${p.name} deleted.`); };

  return (
    <Page header={<PageHeader title="Skills" lede={PAGE_SUB.procedures(info.name)} actions={<><TryButton worker={worker} /><TextButton variant="primary" type="button" prefixIcon="CirclePlus" onClick={() => navigate(newProcedurePath(worker))}>New skill</TextButton></>} />}>
      <div className="pr-page">
        <div className="pr-tools">
          <HorizontalTabs className="pr-tabs" value={filter} onValueChange={(next) => setFilter(next as Filter)}>
            <HorizontalTabs.List aria-label="Filter skills">
              {([['all', 'All'], ['live', 'Live'], ['draft', 'Draft']] as [Filter, string][]).map(([id, label]) => (
                <HorizontalTabs.Trigger key={id} value={id} badge={counts[id]}>{label}</HorizontalTabs.Trigger>
              ))}
            </HorizontalTabs.List>
          </HorizontalTabs>
          <Search className="pr-search" aria-label="Search skills" placeholder="Search skills" value={query} onValueChange={setQuery} />
        </div>

        {shown.length ? (
          <ul className="pr-sops" aria-label="Skills">
            {shown.map((p) => <SopRow key={p.id} procedure={p} onOpen={() => open(p)} onDuplicate={() => duplicate(p)} onDelete={() => remove(p)} />)}
          </ul>
        ) : <p className="pr-empty">{q ? `Nothing matches “${query.trim()}”.` : 'Nothing here yet.'}</p>}
      </div>
      {toast}
    </Page>
  );
}

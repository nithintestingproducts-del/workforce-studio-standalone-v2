import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { proceduresFor, useProcedureState } from '../procedures/store';
import { useDemoVersion } from '../procedures/demoVersion';
import { editProcedurePath } from '../procedures/paths';
import { useJobScope } from '../jobs/jobGrants';
import { Icon, InputField, Search, SliderPanel, Tag, TextButton } from '@freshworks/dew-components';
import {
  categoryScope, dispatchStudio, groupState, sourceScope, unitOf, useStudio, workerById, type WorkerId,
} from '../../../lib/studio';
import { AppMark } from '../jobs/AppMark';

type Check = 'all' | 'some' | 'none';

/** A tri-state checkbox that is also a button, so the whole row is the target. */
export function Box({ state }: { state: Check }) {
  return (
    <i className={`kn-cb is-${state}`} aria-hidden="true">
      {state === 'all' ? <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m3.5 8.5 3 3 6-7" /></svg> : state === 'some' ? <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M4 8h8" /></svg> : null}
    </i>
  );
}

/** One source, opened: the folders it may read, what to include, which skills read it, and whether to respect each person's access. */
export function SourceSheet({ worker, index, onClose, onBack, onSiteAdded, onRemove, readOnly = false }: { /** Look but do not change: Knowledge Curator's IT workspace is built in. */ readOnly?: boolean; worker: WorkerId; index: number; onClose: () => void; /** Opened from Add knowledge: a way back to the other sources. */ onBack?: () => void; /** A website was added here: it starts processing. */ onSiteAdded?: (domain: string) => void; /** Opened from one job's list: takes the source off that job. It does not remove the source from the worker. */ onRemove?: () => void }) {
  const state = useStudio();
  const source = state.sources[worker][index];
  const [query, setQuery] = useState('');
  // Add websites is a second view in the same slider: one or more address fields, then back to the list with them ticked.
  const [adding, setAdding] = useState(false);
  const [drafts, setDrafts] = useState<string[]>(['']);
  const [bad, setBad] = useState<number[]>([]);
  // Sites added in this visit: ticked and marked New on the list, and processed only when Start adding is pressed.
  const [fresh, setFresh] = useState<string[]>([]);
  const info = workerById(worker);
  // How many categories were chosen when the sheet opened, so the button can say Add or Update.
  const opened = useRef<number | null>(null);
  if (!source) return null;
  const chosenNow = source.folders.reduce((sum, group) => sum + group.items.filter((item) => item.selected).length, 0);
  if (opened.current === null) opened.current = chosenNow;
  useProcedureState();
  useJobScope();
  const [version] = useDemoVersion();
  // Procedures exist only in the future-state version.
  const usedBy = version !== 'postweb' ? [] : proceduresFor(worker).filter((proc) => proc.uses?.some((item) => item.kind === 'knowledge' && item.app === source.app));
  const scope = sourceScope(source);
  // A website is listed by its address alone: no pages or sections underneath.
  const isWeb = source.app === 'Public website';
  const sites = source.folders.filter((group) => !group.locked);
  const readSites = sites.filter((group) => group.items.some((item) => item.selected)).length;
  const q = query.trim().toLowerCase();
  // "https://help.acme.com/path" and "help.acme.com" are the same site: keep the address, drop the rest.
  const domainOf = (text: string) => text.trim().toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/^www\./, '').split(/[/?#]/)[0] ?? '';
  const valid = (text: string) => /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domainOf(text));
  const filled = drafts.map((text, i) => ({ text, i })).filter(({ text }) => text.trim());
  const openAdd = () => { setDrafts(['']); setBad([]); setAdding(true); };
  const addSites = () => {
    const wrong = filled.filter(({ text }) => !valid(text)).map(({ i }) => i);
    if (wrong.length) { setBad(wrong); return; }
    const domains = [...new Set(filled.map(({ text }) => domainOf(text)))];
    for (const domain of domains) dispatchStudio({ type: 'webAdd', worker, domain });
    setFresh((now) => [...new Set([...now, ...domains])]);
    setAdding(false); setQuery('');
  };
  // Start adding: the new sites that are still ticked begin processing, and the slider closes.
  const startAdding = () => {
    for (const domain of fresh) if (source.folders.find((group) => group.group === domain)?.items.some((item) => item.selected)) onSiteAdded?.(domain);
    onClose();
  };

  // The Freshservice knowledge base is the one source we run ourselves, so its sheet is only the folders to read, and Add categories.
  // The skills that read it are set for you (only the ones that need it), and it always shares only what each person may see.
  // Every connector now shows only the folders to read, with no extra options.
  const isCatalog = source.app === 'Freshservice Service Catalog';
  const simple = source.app === 'Freshservice' || isCatalog;
  const cats = categoryScope(source);
  // The IT Support workspace: every category, chosen together with its header or one by one. A category a Studio rule blocks is not shown at all.
  const wsCategories = source.folders.map((group, gi) => ({ group, gi })).filter(({ group }) => !group.locked);
  const wsItems = wsCategories.flatMap(({ group }) => group.items);
  const wsCount = wsItems.reduce((sum, item) => sum + item.count, 0);
  const wsState: Check = wsItems.length && wsItems.every((item) => item.selected) ? 'all' : wsItems.some((item) => item.selected) ? 'some' : 'none';
  const toggleWorkspace = () => {
    // All chosen: clear every category. Otherwise: choose every category that is not fully chosen yet.
    for (const { group, gi } of wsCategories) if (wsState === 'all' || groupState(group) !== 'all') dispatchStudio({ type: 'srcGroup', worker, index, group: gi });
  };

  return (
    <SliderPanel open onOpenChange={(open) => { if (!open) onClose(); }}>
      <SliderPanel.Content size="lg" placement="right" portalTarget={document.body} onClose={onClose} aria-label={`${source.name} settings`}>
        <SliderPanel.Content.Heading
          customHeader={
            isWeb && adding ? (
              <div className="kn-sheet-top">
                <TextButton variant="link" size="mini" type="button" prefixIcon="ArrowLeft" className="kn-sheet-back" aria-label="Back to the websites" onClick={() => setAdding(false)}>Back</TextButton>
                <div className="kn-sheet-head">
                  <AppMark app={source.app} />
                  <div>
                    <h3>Add websites</h3>
                    <p>Enter the address of each site {info.name} may read.</p>
                  </div>
                </div>
              </div>
            ) : (
            <div className="kn-sheet-top">
            {onBack ? <TextButton variant="link" size="mini" type="button" prefixIcon="ArrowLeft" className="kn-sheet-back" aria-label="Back to Add knowledge" onClick={onBack}>Back</TextButton> : null}
            <div className="kn-sheet-head">
              <AppMark app={source.app === 'Freshservice' ? 'Freshservice knowledge base' : source.app} />
              <div>
                <h3>{source.name}</h3>
                <p>{isWeb ? (readSites ? `${readSites} ${readSites === 1 ? 'website' : 'websites'} chosen` : `Choose the websites ${info.name} may read`) : simple ? (cats.categories ? `${cats.categories} categor${cats.categories > 1 ? 'ies' : 'y'} · ${cats.items.toLocaleString('en-US')} ${unitOf(source, cats.items)} chosen` : `Choose the categories ${info.name} may read`) : scope.folders ? `${scope.folders} folder${scope.folders > 1 ? 's' : ''} · ${scope.items.toLocaleString('en-US')} ${unitOf(source, scope.items)} chosen` : `Choose what ${info.name} may read`}</p>
              </div>
            </div>
            </div>
            )
          }
        />
        {isWeb && adding ? (
          <>
            <SliderPanel.Content.Body className="kn-sheet-body">
              <form id="kn-addsites" className="kn-addsites" onSubmit={(event) => { event.preventDefault(); addSites(); }}>
                {drafts.map((text, i) => (
                  <InputField key={i} hasError={bad.includes(i)}>
                    <InputField.Label>{drafts.length > 1 ? `Website address ${i + 1}` : 'Website address'}</InputField.Label>
                    <InputField.Field>
                      <InputField.Input autoFocus={i === drafts.length - 1} placeholder="help.yourcompany.com" value={text} onChange={(next) => { setDrafts((now) => now.map((item, j) => (j === i ? String(next ?? '') : item))); setBad((now) => now.filter((j) => j !== i)); }} />
                    </InputField.Field>
                    {bad.includes(i) ? <InputField.ErrorMessage>Enter a web address, like help.yourcompany.com.</InputField.ErrorMessage> : null}
                  </InputField>
                ))}
                <div className="kn-addsites-more">
                  <TextButton variant="link" size="mini" type="button" prefixIcon="CirclePlus" onClick={() => setDrafts((now) => [...now, ''])}>Add more</TextButton>
                </div>
                <p className="kn-addsites-note">Each site is read in the background once you start adding. You can use it once it shows Ready.</p>
              </form>
            </SliderPanel.Content.Body>
            <SliderPanel.Content.Footer className="kn-sheet-foot ds-foot">
              <TextButton variant="secondary" type="button" onClick={() => setAdding(false)}>Cancel</TextButton>
              <TextButton variant="primary" type="submit" form="kn-addsites" disabled={!filled.length}>{filled.length > 1 ? `Add ${filled.length} websites` : 'Add website'}</TextButton>
            </SliderPanel.Content.Footer>
          </>
        ) : (
        <>
        <SliderPanel.Content.Body className={`kn-sheet-body${readOnly ? ' kn-readonly' : ''}`}>
          {usedBy.length ? (
            <section className="kn-usedby" aria-labelledby="kn-usedby-h">
              <h4 id="kn-usedby-h">Custom skills that use it</h4>
              <ul>{usedBy.map((proc) => <li key={proc.id}><Link to={editProcedurePath(worker, proc.id)} onClick={onClose}>{proc.name}</Link><small>{proc.job === 'All jobs' ? 'All jobs' : proc.job}</small></li>)}</ul>
            </section>
          ) : null}
          <section aria-labelledby="kn-folders">
            <h4 id="kn-folders">{isWeb ? 'Websites' : simple ? 'Categories' : 'Categories and folders'}</h4>
            {isWeb ? (
              <>
                {/* Search and Add new website sit together, the same pair as in Files. */}
                <div className="ds-bar">
                  <b>{readSites} of {sites.length} selected</b>
                  <div className="ds-tools">
                    <Search className="ds-search" aria-label="Search websites" placeholder="Search" value={query} onValueChange={setQuery} />
                    {readOnly ? null : <TextButton variant="secondary" type="button" prefixIcon="CirclePlus" onClick={openAdd}>Add new website</TextButton>}
                  </div>
                </div>
                <div className="kn-tree">
                  {sites.map((group) => ({ group, gi: source.folders.indexOf(group) })).filter(({ group }) => !q || group.group.toLowerCase().includes(q)).map(({ group, gi }) => {
                    const gs = groupState(group);
                    const pages = group.items.reduce((sum, item) => sum + item.count, 0);
                    return (
                      <div key={group.group} className="kn-group">
                        <button type="button" role="checkbox" disabled={readOnly} aria-checked={gs === 'some' ? 'mixed' : gs === 'all'} className="kn-group-row" onClick={() => dispatchStudio({ type: 'srcGroup', worker, index, group: gi })}>
                          <Box state={gs} />
                          <b>{group.group}{fresh.includes(group.group) ? <Tag variant="blue">New</Tag> : null}</b>
                          <small>{fresh.includes(group.group) ? 'Ready to add' : `${pages.toLocaleString('en-US')} ${pages === 1 ? 'URL' : 'URLs'}`}</small>
                        </button>
                      </div>
                    );
                  })}
                </div>
                {q && sites.length && !sites.some((group) => group.group.toLowerCase().includes(q)) ? <p className="kl-empty">Nothing matches “{query.trim()}”.</p> : null}
              </>
            ) : simple ? (
              <>
                {/* The Freshservice knowledge base is chosen by category alone: there is no folder level to pick from. */}
                <p className="kn-bycat">{readOnly ? 'Knowledge Curator reads the whole IT workspace. These categories are built in, so they cannot be removed or changed.' : <>Choose categories. Each one brings all of its {isCatalog ? 'catalog items' : 'articles'}, so there are no folders to pick from here.</>}</p>
                <div className="kn-tree kn-ws-tree">
                  <div className="kn-ws">
                    <button type="button" role={readOnly ? undefined : 'checkbox'} disabled={readOnly} aria-checked={readOnly ? undefined : wsState === 'some' ? 'mixed' : wsState === 'all'} className="kn-ws-head" onClick={toggleWorkspace}>
                      <Box state={wsState} />
                      <span className="kn-ws-ic" aria-hidden="true"><Icon name="Workspace/IT" size="md" color="currentColor" /></span>
                      <span className="kn-ws-t"><b>{isCatalog ? 'Service Catalog' : 'IT Support'}</b><small>Select all {wsCategories.length} categories</small></span>
                      <small className="kn-ws-n">{wsCount.toLocaleString('en-US')} {source.unit}</small>
                    </button>
                    <div className="kn-ws-body">
                      {wsCategories.map(({ group, gi }) => {
                        const gs = groupState(group);
                        const total = group.items.reduce((sum, item) => sum + item.count, 0);
                        return (
                          <div key={group.group} className="kn-cat">
                            <button type="button" role={readOnly ? undefined : 'checkbox'} disabled={readOnly} aria-checked={readOnly ? undefined : gs === 'some' ? 'mixed' : gs === 'all'} className="kn-cat-row" onClick={() => dispatchStudio({ type: 'srcGroup', worker, index, group: gi })}>
                              <Box state={gs} />
                              <b>{group.group}</b>
                              <small>{total.toLocaleString('en-US')} {unitOf(source, total)}</small>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </>
            ) : (
            <div className="kn-tree">
              {source.folders.map((group, gi) => {
                const gs = groupState(group);
                return (
                  <div key={group.group} className={`kn-group${group.locked ? ' is-locked' : ''}`}>
                    <button type="button" role="checkbox" aria-checked={gs === 'some' ? 'mixed' : gs === 'all'} disabled={group.locked || readOnly} className="kn-group-row" onClick={() => dispatchStudio({ type: 'srcGroup', worker, index, group: gi })}>
                      <Box state={group.locked ? 'none' : gs} />
                      <b>{group.group}</b>
                      <small>{group.locked ? 'Blocked by a Studio rule' : `${group.items.reduce((sum, item) => sum + item.count, 0).toLocaleString('en-US')} ${source.unit}`}</small>
                    </button>
                    {group.locked ? null : group.items.map((item, ii) => (
                      <button key={item.name} type="button" role="checkbox" disabled={readOnly} aria-checked={item.selected} className="kn-item-row" onClick={() => dispatchStudio({ type: 'srcItem', worker, index, group: gi, item: ii })}>
                        <Box state={item.selected ? 'all' : 'none'} />
                        <span>{item.name}</span>
                        <small>{item.count.toLocaleString('en-US')}</small>
                      </button>
                    ))}
                  </div>
                );
              })}
            </div>
            )}
          </section>
        </SliderPanel.Content.Body>
        <SliderPanel.Content.Footer className="kn-sheet-foot">
          {readOnly ? (
            <TextButton variant="secondary" type="button" onClick={onClose}>Close</TextButton>
          ) : isWeb && fresh.length ? (
            <TextButton variant="primary" type="button" onClick={startAdding}>Start adding</TextButton>
          ) : (
            <>
              {onRemove ? <span className="kn-foot-start"><TextButton variant="secondary" type="button" onClick={onRemove}>Remove from this job</TextButton></span> : null}
              <TextButton variant="primary" type="button" disabled={simple && chosenNow === 0} onClick={onClose}>{simple ? (opened.current === 0 ? 'Add categories' : 'Update categories') : isWeb ? 'Add websites' : 'Add files'}</TextButton>
            </>
          )}
        </SliderPanel.Content.Footer>
        </>
        )}
      </SliderPanel.Content>
    </SliderPanel>
  );
}

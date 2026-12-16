import { useRef, useState } from 'react';
import { Icon, Search, SliderPanel, Tag, TextButton } from '@freshworks/dew-components';
import type { KnowledgeFile } from '../../../lib/studio';
import { dispatchStudio, getStudioState, workerById, type WorkerId } from '../../../lib/studio';
import { FileMark, NoteMark } from './KnowledgeLibrary';
import { ACCEPT, asKnowledge } from './AddKnowledge';
import { Box } from './SourceSheet';

/*
  The files a worker has, opened: every one of them, ticked when it is read. Untick what it should leave alone, and Save.
  Nothing changes until Save, and Save returns to where this was opened from.

  Add new file is a second view in the same slider: a drop zone with Browse at the top, then the files other digital workers already
  read, to tick and add here. Adding returns to the list with the new files ticked and marked New; Save keeps them and they start processing.
*/
const MAX_BYTES = 25 * 1_048_576;
const EXTENSIONS = ACCEPT.split(',');
const allowed = (file: File) => EXTENSIONS.some((ext) => file.name.toLowerCase().endsWith(ext)) && file.size <= MAX_BYTES;
export function FilesSheet({ worker, onClose, onBack, onSaved, onProcessing }: { worker: WorkerId; onClose: () => void; onBack?: () => void; onSaved: (read: number, total: number) => void; /** Start adding: these new files begin processing. */ onProcessing: (ids: string[]) => void }) {
  const short = workerById(worker).name;
  const all = getStudioState().files[worker] ?? [];
  const [read, setRead] = useState<string[]>(() => all.filter((file) => !(getStudioState().filesOff[worker] ?? []).includes(file.id)).map((file) => file.id));
  const [query, setQuery] = useState('');
  // The Add files view: files chosen from the computer, files ticked from other workers, and whether the drop zone is being dragged over.
  const [adding, setAdding] = useState(false);
  const [staged, setStaged] = useState<KnowledgeFile[]>([]);
  const [borrowed, setBorrowed] = useState<string[]>([]);
  const [over, setOver] = useState(false);
  const [fresh, setFresh] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const take = (list: FileList | File[] | null) => {
    const picked = Array.from(list ?? []).filter(allowed);
    if (picked.length) setStaged((now) => [...now, ...picked.map((file, i) => asKnowledge(file, now.length + i))]);
  };
  // Files other digital workers read that this one does not, once each, with who has them.
  const others = (() => {
    const mine = new Set(all.map((file) => file.id));
    const out = new Map<string, { file: KnowledgeFile; holders: string[] }>();
    for (const [id, list] of Object.entries(getStudioState().files) as [WorkerId, KnowledgeFile[]][]) {
      if (id === worker) continue;
      for (const file of list) {
        if (mine.has(file.id)) continue;
        const entry = out.get(file.id) ?? { file, holders: [] };
        entry.holders.push(workerById(id).name);
        out.set(file.id, entry);
      }
    }
    return [...out.values()];
  })();
  const openAdd = () => { setStaged([]); setBorrowed([]); setAdding(true); };
  const chosen = staged.length + borrowed.length;
  const addChosen = () => {
    const taken = others.filter(({ file }) => borrowed.includes(file.id)).map(({ file }) => ({ ...file }));
    const added = [...staged, ...taken];
    if (!added.length) return;
    dispatchStudio({ type: 'fileAdd', worker, files: added });
    setRead((now) => [...new Set([...now, ...added.map((file) => file.id)])]);
    setFresh((now) => [...new Set([...now, ...added.map((file) => file.id)])]);
    setAdding(false); setQuery('');
  };
  const q = query.trim().toLowerCase();
  const shown = all.filter((file) => !q || file.name.toLowerCase().includes(q));
  const toggle = (id: string) => setRead((now) => (now.includes(id) ? now.filter((item) => item !== id) : [...now, id]));
  const state = read.length === 0 ? 'none' : read.length === all.length ? 'all' : 'some';
  const save = () => {
    dispatchStudio({ type: 'filesOff', worker, ids: all.filter((file) => !read.includes(file.id)).map((file) => file.id) });
    onSaved(read.length, all.length);
  };
  // Save: what is still ticked of the new files begins processing, and the slider closes.
  const startAdding = () => {
    dispatchStudio({ type: 'filesOff', worker, ids: all.filter((file) => !read.includes(file.id)).map((file) => file.id) });
    onProcessing(fresh.filter((id) => read.includes(id)));
    onClose();
  };

  return (
    <SliderPanel open onOpenChange={(open) => { if (!open) onClose(); }}>
      <SliderPanel.Content size="lg" placement="right" portalTarget={document.body} onClose={onClose} aria-label="Files">
        <SliderPanel.Content.Heading
          customHeader={adding ? (
            <div className="kn-sheet-top">
              <TextButton variant="link" size="mini" type="button" prefixIcon="ArrowLeft" className="kn-sheet-back" aria-label="Back to the files" onClick={() => setAdding(false)}>Back</TextButton>
              <div className="kn-sheet-head">
                <NoteMark size={40} />
                <div>
                  <h3>Add files</h3>
                  <p>Drop new files, or use ones other digital workers already read.</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="kn-sheet-top">
              {onBack ? <TextButton variant="link" size="mini" type="button" prefixIcon="ArrowLeft" className="kn-sheet-back" aria-label="Back to Add knowledge" onClick={onBack}>Back</TextButton> : null}
              <div className="kn-sheet-head">
                <NoteMark size={40} />
                <div>
                  <h3>Files</h3>
                  <p>Choose the files {short} reads.</p>
                </div>
              </div>
            </div>
          )}
        />
        {adding ? (
          <>
            <SliderPanel.Content.Body className="kn-sheet-body ds-body">
              <input ref={input} type="file" multiple accept={ACCEPT} hidden onChange={(event) => { take(event.target.files); event.target.value = ''; }} />
              {/* The drop zone: drag files in, or Browse, which is also the way in from the keyboard. */}
              <div
                className={`kn-drop${over ? ' is-over' : ''}`}
                onDragOver={(event) => { event.preventDefault(); setOver(true); }}
                onDragLeave={() => setOver(false)}
                onDrop={(event) => { event.preventDefault(); setOver(false); take(event.dataTransfer.files); }}
              >
                <span className="kn-drop-ic" aria-hidden="true"><Icon name="Upload" size="lg" color="currentColor" /></span>
                <b>Drag and drop files here</b>
                <small>or</small>
                <TextButton variant="secondary" type="button" onClick={() => input.current?.click()}>Browse files</TextButton>
                <small>PDF, Word, Excel, PowerPoint or text. Up to 25 MB each.</small>
              </div>
              {staged.length ? (
                <section className="ds-place" aria-label="Files to add">
                  <p className="kn-addfiles-h"><b>{staged.length} {staged.length === 1 ? 'file' : 'files'} from your computer</b></p>
                  <ul className="ds-docs">
                    {staged.map((file) => (
                      <li key={file.id}>
                        <span className="ds-doc is-static">
                          <FileMark kind={file.kind} />
                          <span className="ds-doc-text"><b>{file.name}</b><small>{file.kind} · {file.size}</small></span>
                          <TextButton variant="link" size="mini" type="button" onClick={() => setStaged((now) => now.filter((item) => item.id !== file.id))}>Remove</TextButton>
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
              <section className="ds-place" aria-label="Files from other digital workers">
                <p className="kn-addfiles-h"><b>From other digital workers</b><small>{borrowed.length} of {others.length} selected</small></p>
                {others.length ? (
                  <ul className="ds-docs">
                    {others.map(({ file, holders }) => (
                      <li key={file.id}>
                        <button type="button" role="checkbox" aria-checked={borrowed.includes(file.id)} className="ds-doc" onClick={() => setBorrowed((now) => (now.includes(file.id) ? now.filter((item) => item !== file.id) : [...now, file.id]))}>
                          <Box state={borrowed.includes(file.id) ? 'all' : 'none'} />
                          <FileMark kind={file.kind} />
                          <span className="ds-doc-text"><b>{file.name}</b><small>{file.kind} · {file.size} · Added to {holders.join(', ')}</small></span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : <p className="kl-empty">Every file the other digital workers read is already here.</p>}
              </section>
            </SliderPanel.Content.Body>
            <SliderPanel.Content.Footer className="kn-sheet-foot ds-foot">
              <TextButton variant="secondary" type="button" onClick={() => setAdding(false)}>Cancel</TextButton>
              <TextButton variant="primary" type="button" disabled={!chosen} onClick={addChosen}>{chosen > 1 ? `Add ${chosen} files` : 'Add file'}</TextButton>
            </SliderPanel.Content.Footer>
          </>
        ) : (
        <>
        <SliderPanel.Content.Body className="kn-sheet-body ds-body">
          <div className="ds-bar">
            <b>{read.length} of {all.length} selected</b>
            <div className="ds-tools">
              <Search className="ds-search" aria-label="Search files" placeholder="Search" value={query} onValueChange={setQuery} />
              <TextButton variant="secondary" type="button" prefixIcon="CirclePlus" onClick={openAdd}>Add new file</TextButton>
            </div>
          </div>
          {all.length ? (
            <section className="ds-place" aria-label="All files">
              <button type="button" role="checkbox" aria-checked={state === 'some' ? 'mixed' : state === 'all'} className="ds-place-head" onClick={() => setRead(state === 'all' ? [] : all.map((file) => file.id))}>
                <Box state={state} />
                <span><b>All files</b><small>{all.length} {all.length === 1 ? 'file' : 'files'}</small></span>
              </button>
              <ul className="ds-docs">
                {shown.map((file) => (
                  <li key={file.id}>
                    <button type="button" role="checkbox" aria-checked={read.includes(file.id)} className="ds-doc" onClick={() => toggle(file.id)}>
                      <Box state={read.includes(file.id) ? 'all' : 'none'} />
                      <FileMark kind={file.kind} />
                      <span className="ds-doc-text"><b>{file.name}{fresh.includes(file.id) ? <Tag variant="blue">New</Tag> : null}</b><small>{fresh.includes(file.id) ? `${file.kind} · ${file.size} · Ready to add` : `${file.kind} · ${file.size} · Added ${file.added}`}</small></span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : <p className="kl-empty">No files yet. Choose Add new file and they appear here.</p>}
          {q && all.length && !shown.length ? <p className="kl-empty">Nothing matches “{query.trim()}”.</p> : null}
        </SliderPanel.Content.Body>
        <SliderPanel.Content.Footer className="kn-sheet-foot ds-foot">
          <TextButton variant="secondary" type="button" onClick={onBack ?? onClose}>Cancel</TextButton>
          {fresh.length ? <TextButton variant="primary" type="button" onClick={startAdding}>Save</TextButton> : <TextButton variant="primary" type="button" onClick={save}>Add files</TextButton>}
        </SliderPanel.Content.Footer>
        </>
        )}
      </SliderPanel.Content>
    </SliderPanel>
  );
}

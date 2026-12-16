import { useEffect, useLayoutEffect, useRef, useState, type ClipboardEvent, type DragEvent, type ReactNode, type RefObject } from 'react';
import { Icon, IconButton, Spinner } from '@freshworks/dew-components';
import type { Attachment, Msg } from './chat';
import './try.css';
import './tryPane.css';

/*
  The pieces of the Test pane that every AI pane shares, so the procedure assistant is the same thing and not a lookalike: the box you type
  in (attachments inside it, the text growing line by line, Attach on the left and Send on the right) and the grey bubble a sent message
  sits in, with its images and files. Test and the assistant both use these.
*/

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** What was sent, as in the Figma: a grey bubble with its top-right corner tucked in, the images under it, then each file as a chip. */
export function UserMessage({ msg }: { msg: Extract<Msg, { role: 'user' }> }) {
  const images = msg.files?.filter((file) => file.kind === 'image') ?? [];
  const docs = msg.files?.filter((file) => file.kind !== 'image') ?? [];
  return (
    <div className="tp-user">
      <p className="tp-bubble">{msg.text}</p>
      {images.length ? <ul className="tp-sent-images" aria-label="Images">{images.map((file) => <li key={file.id}><img src={file.url} alt={file.name} /></li>)}</ul> : null}
      {docs.length ? <ul className="tp-sent-files" aria-label="Files">{docs.map((file) => <li key={file.id} className="tp-file"><FileIcon kind={file.kind} /><span className="tp-file-name">{file.name}</span></li>)}</ul> : null}
    </div>
  );
}

export const FileIcon = ({ kind }: { kind: Attachment['kind'] }) => <Icon name={kind === 'video' ? 'Video' : 'DocumentPaper'} size="sm" color="currentColor" />;

/** How many files one message can carry. */
const MAX_FILES = 10;
let nextFileId = 1;
type Pending = Attachment & { loading: boolean };
const kindOfFile = (file: File): Attachment['kind'] =>
  file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : file.type === 'application/pdf' || /\.pdf$/i.test(file.name) ? 'pdf' : 'file';

/**
 * The AI input box, after the Figma: the attachments sit inside it (images as small tiles, files as full-width chips, each with a
 * spinner while it loads and a cross to take it off), then the text, which grows line by line until the box reaches its full height and
 * scrolls. Attach on the left and Send on the right. It stays while a run works; Send waits for the answer.
 */
export function Composer({ busy, input, onSend, placeholder = 'Ask me anything', label = 'Message', leading }: {
  busy: boolean; input: RefObject<HTMLTextAreaElement>;
  /** What happens to a message: the text, and the files that go with it. */
  onSend: (text: string, files: Attachment[]) => void;
  placeholder?: string; label?: string;
  /** Small controls that sit beside Attach, on the left of the tools row (the assistant's Plan and Auto-approve). */
  leading?: ReactNode;
}) {
  const [draft, setDraft] = useState('');
  const [files, setFiles] = useState<Pending[]>([]);
  const [over, setOver] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  useLayoutEffect(() => {
    const el = input.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [draft, input]);

  const loading = files.some((file) => file.loading);
  const canSend = !busy && !loading && draft.trim().length > 0;
  const full = files.length >= MAX_FILES;
  const images = files.filter((file) => file.kind === 'image');
  const docs = files.filter((file) => file.kind !== 'image');

  const add = (list: FileList | File[]) => {
    const next: Pending[] = [...list].slice(0, MAX_FILES - files.length).map((file) => {
      const kind = kindOfFile(file);
      return { id: nextFileId++, name: file.name, kind, url: kind === 'image' ? URL.createObjectURL(file) : undefined, loading: true };
    });
    if (!next.length) return;
    setFiles((cur) => [...cur, ...next]);
    next.forEach((file, i) => {
      timers.current.push(window.setTimeout(() => setFiles((cur) => cur.map((c) => (c.id === file.id ? { ...c, loading: false } : c))), reduced() ? 0 : 700 + i * 260));
    });
  };
  const remove = (id: number) => setFiles((cur) => {
    const gone = cur.find((file) => file.id === id);
    if (gone?.url) URL.revokeObjectURL(gone.url);
    return cur.filter((file) => file.id !== id);
  });
  const submit = (event: { preventDefault: () => void }) => {
    event.preventDefault();
    if (!canSend) return;
    const sent: Attachment[] = files.map(({ loading: _l, ...file }) => file);
    const text = draft;
    setDraft('');
    setFiles([]);
    onSend(text, sent);
  };
  const onPaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    if (event.clipboardData.files.length) { event.preventDefault(); add(event.clipboardData.files); }
  };
  const onDrop = (event: DragEvent<HTMLFormElement>) => {
    if (!event.dataTransfer.files.length) return;
    event.preventDefault();
    setOver(false);
    add(event.dataTransfer.files);
  };

  return (
    <form className={`tp-composer${draft || files.length ? ' has-content' : ''}${over ? ' is-over' : ''}`} onSubmit={submit}
      onDragOver={(event) => { if (event.dataTransfer.types.includes('Files')) { event.preventDefault(); setOver(true); } }}
      onDragLeave={() => setOver(false)} onDrop={onDrop}>
      <div className="tp-box">
        <div className="tp-scroll">
          {images.length ? (
            <ul className="tp-images" aria-label="Images to send">
              {images.map((file) => (
                <li key={file.id} className={file.loading ? 'is-loading' : ''}>
                  <img src={file.url} alt={file.name} />
                  {file.loading ? <span className="tp-veil" role="status" aria-label={`Uploading ${file.name}`}><Spinner size="sm" /></span> : null}
                  <button type="button" className="tp-x" aria-label={`Remove ${file.name}`} onClick={() => remove(file.id)}><Icon name="CrossSmall" size="xs" color="currentColor" /></button>
                </li>
              ))}
            </ul>
          ) : null}
          {docs.length ? (
            <ul className="tp-docs" aria-label="Files to send">
              {docs.map((file) => (
                <li key={file.id} className="tp-file is-wide">
                  {file.loading ? <span role="status" aria-label={`Uploading ${file.name}`} className="tp-file-ic"><Spinner size="sm" /></span> : <span className="tp-file-ic"><FileIcon kind={file.kind} /></span>}
                  <span className="tp-file-name">{file.name}</span>
                  <IconButton size="mini" iconName="CrossSmall" withBackground={false} aria-label={`Remove ${file.name}`} onClick={() => remove(file.id)} />
                </li>
              ))}
            </ul>
          ) : null}
          <textarea ref={input} rows={1} aria-label={label} autoComplete="off" placeholder={placeholder} value={draft}
            onChange={(event) => setDraft(event.target.value)} onPaste={onPaste}
            onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); submit(event); } }} />
        </div>
        <div className="tp-tools">
          {leading ? <span className="tp-left"><IconButton iconName="Attachment" withBackground={false} aria-label={full ? `Up to ${MAX_FILES} files` : 'Attach files'} disabled={full} onClick={() => picker.current?.click()} />{leading}</span> : <IconButton iconName="Attachment" withBackground={false} aria-label={full ? `Up to ${MAX_FILES} files` : 'Attach files'} disabled={full} onClick={() => picker.current?.click()} />}
          <input ref={picker} className="tp-picker" type="file" multiple tabIndex={-1} aria-hidden="true" accept="image/*,video/*,.pdf,.doc,.docx,.txt,.csv,.log,.json"
            onChange={(event) => { if (event.target.files) add(event.target.files); event.target.value = ''; }} />
          <IconButton type="submit" iconName="Send" withBackground={false} aria-label="Send" disabled={!canSend} />
        </div>
      </div>
    </form>
  );
}


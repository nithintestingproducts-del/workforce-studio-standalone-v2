import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TextButton } from '@freshworks/dew-components';
import { buildScript, scriptStart } from './script';
import { getTicketAnalysis } from './ticketAnalysis';
import type { AskStep, FeedItem, PanelId, ScriptContext, ScriptStep, StepperId } from './types';
import WorkerPanel from './WorkerPanel';
import {
  BreakdownPanel,
  DryRunPanel,
  PicksPanel,
  PromisesPanel,
  ReassurePanel,
  ScanPanel,
  WalkPanel,
} from './MessagePanels';

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function renderRich(text: string) {
  return text.split(/(<b>.*?<\/b>)/g).map((part, index) => {
    const bold = part.match(/^<b>(.*)<\/b>$/);
    return bold ? <strong key={index}>{bold[1]}</strong> : <span key={index}>{part}</span>;
  });
}

function wait(ms: number, halted: () => boolean) {
  if (halted() || ms <= 0) return Promise.resolve();
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function mentionedWorker(text: string) {
  const plain = text.replace(/<[^>]+>/g, '').toLowerCase();
  const names: [string, string][] = [
    ['ticket resolver', 'resolver'],
    ['workplace concierge', 'concierge'],
    ['knowledge curator', 'curator'],
    ['concierge', 'concierge'],
    ['curator', 'curator'],
    ['resolver', 'resolver'],
  ];
  for (const [name, id] of names) {
    if (plain.includes(name)) return id;
  }
  return null;
}

export default function ConversationStep() {
  const navigate = useNavigate();
  const analysis = useMemo(() => getTicketAnalysis(), []);
  const script = useMemo(() => buildScript(analysis), [analysis]);
  const reduce = useRef(prefersReducedMotion());
  const listRef = useRef<HTMLDivElement>(null);
  const ctxRef = useRef<ScriptContext>({ ticketChoice: -1 });
  const resumeRef = useRef<(id: string) => void>(() => {});
  const picksNextRef = useRef<string | undefined>(undefined);

  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [ask, setAsk] = useState<AskStep | null>(null);
  const [stage, setStage] = useState<StepperId>('welcome');
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const [lit, setLit] = useState<ReadonlySet<string>>(() => new Set());
  const [deployed, setDeployed] = useState(false);
  const [selectedWorkers, setSelectedWorkers] = useState<Record<string, boolean>>({ resolver: true });
  const [scanned, setScanned] = useState(false);
  const [walkNote, setWalkNote] = useState('');
  const [scanPhase, setScanPhase] = useState('Reading your recent tickets in Freshservice…');
  const [scanWidth, setScanWidth] = useState(0);
  const [dryCount, setDryCount] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const [ticketChoice, setTicketChoice] = useState(-1);
  const [chipsLocked, setChipsLocked] = useState(false);
  const [picksLocked, setPicksLocked] = useState(false);
  const [draft, setDraft] = useState('');
  const lockRef = useRef(false);
  const aliveRef = useRef(true);

  useEffect(() => {
    const query = window.matchMedia('(max-width: 1023px)');
    const apply = () => setNarrow(query.matches);
    apply();
    query.addEventListener('change', apply);
    return () => query.removeEventListener('change', apply);
  }, []);

  useEffect(() => {
    aliveRef.current = true;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      aliveRef.current = false;
      root.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: reduce.current ? 'auto' : 'smooth' });
  }, [feed, ask, dryCount, walkNote, scanPhase]);

  useEffect(() => {
    let stop = false;
    const halted = () => stop;
    ctxRef.current = { ticketChoice: -1 };
    setFeed([]);
    setAsk(null);
    setStage('welcome');
    setFocusedId(null);
    setPinnedId(null);
    setLit(new Set());
    setDeployed(false);
    setScanned(false);
    setDryCount(0);
    setChipsLocked(false);
    setPicksLocked(false);
    lockRef.current = false;

    function showAsk(step: AskStep) {
      lockRef.current = false;
      setChipsLocked(false);
      setAsk({ ...step, choices: step.choices.slice(0, 3) });
    }

    function focusMention(text: string) {
      const workerId = mentionedWorker(text);
      if (!workerId) return;
      setFocusedId(workerId);
      setPinnedId(null);
    }

    async function run(startId: string) {
      let id: string | undefined = startId;
      let sinceUser = 0;
      while (id && !halted()) {
        const step: ScriptStep | undefined = script[id];
        if (!step) return;

        if (step.id === 'started') {
          setDeployed(true);
          setStage('done');
        }

        if (step.type === 'say') {
          if (sinceUser >= 2) {
            showAsk({
              id: `more-${step.id}`,
              type: 'ask',
              choices: [{ label: 'Continue', next: step.id }],
            });
            return;
          }
          const text = typeof step.text === 'function' ? step.text(ctxRef.current) : step.text;
          if (step.xp) {
            // TODO: XP hook — award(step.xp.amount, step.xp.label)
          }
          setAsk(null);
          focusMention(text);
          if (!reduce.current) {
            setFeed((current) => [
              ...current.filter((item) => item.kind !== 'typing'),
              { id: `${step.id}-type`, kind: 'typing' },
            ]);
            await wait(500, halted);
            if (halted()) return;
          }
          setFeed((current) => [
            ...current.filter((item) => item.kind !== 'typing'),
            { id: step.id, kind: 'assistant', text, small: step.small },
          ]);
          sinceUser += 1;
          await wait(reduce.current ? 0 : 220, halted);
          id = step.next;
          continue;
        }

        if (step.type === 'ask') {
          showAsk(step);
          return;
        }

        if (step.type === 'show') {
          if (step.xp) {
            // TODO: XP hook — award(step.xp.amount, step.xp.label)
          }
          setAsk(null);
          if (step.lit?.length) {
            setLit((current) => {
              const next = new Set(current);
              step.lit?.forEach((workerId) => next.add(workerId));
              return next;
            });
          }
          if (step.stage) setStage(step.stage);
          if (step.workerId) {
            setFocusedId(step.workerId);
            setPinnedId(null);
          }
          if (step.note) {
            setWalkNote(step.note);
            focusMention(step.note);
          }
          if (step.workerId && window.matchMedia('(max-width: 1023px)').matches) setSheetOpen(true);
          await wait(reduce.current ? 0 : step.delay ?? 0, halted);
          id = step.next;
          continue;
        }

        setAsk(null);

        if (step.panel === 'scan') {
          setFeed((current) => [...current, { id: step.id, kind: 'panel', panel: 'scan' }]);
          setScanPhase('Reading your recent tickets in Freshservice…');
          setScanWidth(reduce.current ? 100 : 0);
          await wait(reduce.current ? 0 : 80, halted);
          setScanWidth(100);
          await wait(reduce.current ? 0 : 1300, halted);
          if (halted()) return;
          setScanPhase('Matching them to what each worker can do…');
          await wait(reduce.current ? 0 : 1100, halted);
          setScanned(true);
          id = step.next;
          continue;
        }

        if (step.panel === 'dryrun') {
          setDryCount(0);
          setFeed((current) => [...current, { id: step.id, kind: 'panel', panel: 'dryrun' }]);
          for (let index = 1; index <= analysis.dryRun.length; index += 1) {
            setDryCount(index);
            await wait(reduce.current ? 0 : 650, halted);
            if (halted()) return;
          }
          id = step.next;
          continue;
        }

        if (step.panel === 'picks') {
          lockRef.current = false;
          picksNextRef.current = step.next;
          setFeed((current) =>
            current.some((item) => item.id === step.id)
              ? current
              : [...current, { id: step.id, kind: 'panel', panel: 'picks' }],
          );
          return;
        }

        setFeed((current) => [...current, { id: step.id, kind: 'panel', panel: step.panel }]);
        id = step.next;
      }
    }

    resumeRef.current = (nextId) => {
      void run(nextId);
    };
    void run(scriptStart);
    return () => {
      stop = true;
    };
  }, [analysis.dryRun.length, script]);

  function choose(index: number) {
    if (!ask || lockRef.current) return;
    const choice = ask.choices[index];
    if (!choice) return;
    lockRef.current = true;
    setChipsLocked(true);
    if (ask.id === 'time-choice') {
      const nextChoice = choice.next === 'ack-known' ? index : -1;
      ctxRef.current.ticketChoice = nextChoice;
      setTicketChoice(nextChoice);
    }
    setFeed((current) => [...current, { id: `${ask.id}-you`, kind: 'user', text: choice.label }]);
    window.requestAnimationFrame(() => {
      resumeRef.current(choice.next);
    });
  }

  function continuePicks() {
    if (lockRef.current || picksLocked) return;
    const count = Object.values(selectedWorkers).filter(Boolean).length;
    if (!count) return;
    lockRef.current = true;
    setPicksLocked(true);
    setFeed((current) => [...current, { id: 'picks-you', kind: 'user', text: 'Continue' }]);
    const next = picksNextRef.current;
    if (!next) {
      lockRef.current = false;
      return;
    }
    window.requestAnimationFrame(() => {
      resumeRef.current(next);
    });
  }

  function sendDraft() {
    const text = draft.trim();
    if (!text) return;
    const replyId = `free-${Date.now()}`;
    setDraft('');
    setFeed((current) => [...current.filter((item) => item.kind !== 'typing'), { id: `${replyId}-you`, kind: 'user', text }]);
    void (async () => {
      if (!reduce.current) {
        setFeed((current) => [
          ...current.filter((item) => item.kind !== 'typing'),
          { id: `${replyId}-type`, kind: 'typing' },
        ]);
        await wait(500, () => !aliveRef.current);
        if (!aliveRef.current) return;
      }
      setFeed((current) => [
        ...current.filter((item) => item.kind !== 'typing'),
        { id: replyId, kind: 'assistant', text: 'I can help with these' },
      ]);
      lockRef.current = false;
      setChipsLocked(false);
    })();
  }

  function pin(id: string) {
    setPinnedId(id);
    if (narrow) setSheetOpen(true);
  }

  return (
    <div className={`onb-conv${narrow ? ' is-narrow' : ''}`}>
      <section className="onb-conv-chat" aria-label="Conversation">
        <header className="onb-conv-head">
          <div>
            <strong>Studio</strong>
            <small>Your setup guide</small>
          </div>
        </header>
        <div className="onb-conv-feed" ref={listRef} aria-live="polite">
          {feed.map((item) => {
            if (item.kind === 'typing') {
              return (
                <p key={item.id} className="onb-conv-typing" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </p>
              );
            }
            if (item.kind === 'user') {
              return (
                <p key={item.id} className="onb-conv-user">
                  {item.text}
                </p>
              );
            }
            if (item.kind === 'assistant') {
              return (
                <p key={item.id} className={`onb-conv-bot${item.small ? ' is-small' : ''}`}>
                  {renderRich(item.text)}
                </p>
              );
            }
            return (
              <div key={item.id} className="onb-conv-panel-msg">
                <PanelView
                  panel={item.panel}
                  analysis={analysis}
                  walkNote={walkNote}
                  scanPhase={scanPhase}
                  scanWidth={scanWidth}
                  ticketChoice={ticketChoice}
                  dryCount={dryCount}
                  selectedWorkers={selectedWorkers}
                  onToggle={(id) => {
                    setSelectedWorkers((current) => ({ ...current, [id]: !current[id] }));
                    setFocusedId(id);
                    if (narrow) setSheetOpen(true);
                  }}
                  onContinue={continuePicks}
                  picksLocked={picksLocked}
                  onOpenStudio={() => navigate('/discover/overview')}
                />
              </div>
            );
          })}
        </div>
        <form
          className="onb-conv-dock"
          onSubmit={(event) => {
            event.preventDefault();
            sendDraft();
          }}
        >
          {ask ? (
            <div className="onb-conv-opts" role="group" aria-label="Replies">
              {ask.choices.map((choice, index) => (
                <button
                  key={choice.label}
                  type="button"
                  className="onb-conv-opt"
                  disabled={chipsLocked}
                  onClick={() => choose(index)}
                >
                  {choice.label}
                </button>
              ))}
            </div>
          ) : null}
          <input
            className="onb-conv-input"
            aria-label="Message"
            placeholder="Ask anything about Studio…"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
        </form>
      </section>
      {narrow && !sheetOpen ? (
        <button type="button" className="onb-conv-sheet-open" onClick={() => setSheetOpen(true)}>
          View workers
        </button>
      ) : null}
      {(!narrow || sheetOpen) && (
        <WorkerPanel
          stage={stage}
          focusedId={focusedId}
          pinnedId={pinnedId}
          lit={lit}
          deployed={deployed}
          selectedWorkers={selectedWorkers}
          analysis={analysis}
          scanned={scanned}
          sheet={narrow}
          onPin={pin}
          onUnpin={() => setPinnedId(null)}
          onCloseSheet={() => setSheetOpen(false)}
        />
      )}
    </div>
  );
}

function PanelView({
  panel,
  analysis,
  walkNote,
  scanPhase,
  scanWidth,
  ticketChoice,
  dryCount,
  selectedWorkers,
  onToggle,
  onContinue,
  picksLocked,
  onOpenStudio,
}: {
  panel: PanelId;
  analysis: ReturnType<typeof getTicketAnalysis>;
  walkNote: string;
  scanPhase: string;
  scanWidth: number;
  ticketChoice: number;
  dryCount: number;
  selectedWorkers: Record<string, boolean>;
  onToggle: (id: string) => void;
  onContinue: () => void;
  picksLocked: boolean;
  onOpenStudio: () => void;
}) {
  if (panel === 'walk') return <WalkPanel note={walkNote} />;
  if (panel === 'promises') return <PromisesPanel />;
  if (panel === 'scan') return <ScanPanel phase={scanPhase} width={scanWidth} />;
  if (panel === 'breakdown') return <BreakdownPanel analysis={analysis} ticketChoice={ticketChoice} />;
  if (panel === 'picks') {
    return (
      <PicksPanel
        analysis={analysis}
        selected={selectedWorkers}
        onToggle={onToggle}
        onContinue={onContinue}
        locked={picksLocked}
      />
    );
  }
  if (panel === 'dryrun') return <DryRunPanel tickets={analysis.dryRun.slice(0, dryCount)} />;
  if (panel === 'reassure') return <ReassurePanel />;
  return (
    <TextButton variant="primary" type="button" onClick={onOpenStudio}>
      Open my Studio
    </TextButton>
  );
}

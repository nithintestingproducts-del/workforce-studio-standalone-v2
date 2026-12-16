import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { EASE_OUT, enter, useReducedMotion } from '../motion';
import { useNavigate, useParams } from 'react-router-dom';
import { Icon, TextButton, Tooltip, type IconName } from '@freshworks/dew-components';
import logoTeams from '@/assets/discover/logo-teams.png';
import logoSlack from '@/assets/discover/logo-slack.png';
import logoEntra from '@/assets/discover/logo-entra.svg';
import logoFreshservice from '@/assets/discover/logo-freshservice.svg';
import sourceDrive from '@/assets/onboarding/source-drive.png';
import sourceNotion from '@/assets/onboarding/source-notion.png';
import sourceConfluence from '@/assets/onboarding/source-confluence.png';
import conciergeArt from '@/assets/onboarding/workers/concierge.png';
import resolverArt from '@/assets/onboarding/workers/resolver.png';
import hardwareArt from '@/assets/onboarding/workers/hardware.png';
import curatorArt from '@/assets/onboarding/workers/curator.png';
import finderArt from '@/assets/onboarding/workers/finder.png';
import cyclerArt from '@/assets/onboarding/workers/cycler.png';
import {
  BottomBar,
  DetailPanel,
  HeroCard,
  ItemCard,
  OnboardingHeader,
  OnboardingShell,
  SectionHeader,
  SegmentedControl,
} from '../shell/pieces';
import { Switch } from '../shell/Switch';
import { Sheet } from '../shell/Sheet';
import { AnimatedNumber } from '../shell/AnimatedNumber';
import { Item, Stagger } from '../shell/Reveal';
import {
  FEED,
  KNOWLEDGE,
  PLANS,
  ROLES,
  SOPS,
  TIERS,
  WORKERS,
  knowledgeShared,
  knowledgeTotal,
  onPlan as workerOnPlan,
  workerById,
  type FeedId,
} from './model';
import WatchItWork from './watch/WatchItWork';
import { CONVERSATION_LEAD } from './watch/stories';

const WORKER_ART: Record<string, string> = {
  conc: conciergeArt,
  tr: resolverArt,
  hh: hardwareArt,
  kc: curatorArt,
  pf: finderArt,
  al: cyclerArt,
};

const WORKER_ICONS: Record<string, IconName> = {
  ir: 'AlertInbox',
  sh: 'Software',
  io: 'Announcement',
  so: 'Signal',
  ia: 'ITOperations',
  sm: 'Route',
  cc: 'Category',
  ae: 'Setup',
  cp: 'Changes',
  ro: 'Releases',
  po: 'ProjectAnalytics',
};

function fmt(value: number) {
  return Math.round(value).toLocaleString('en-US');
}

export default function TourFeed() {
  const navigate = useNavigate();
  const columnRef = useRef<HTMLDivElement>(null);
  // The step lives in the URL (/studio/:step), so a step can be linked to and
  // the browser's Back button steps backwards instead of leaving onboarding.
  const { step: stepParam } = useParams();
  const step = Math.max(0, FEED.findIndex((item) => item.id === stepParam));
  const [reached, setReached] = useState(step);
  const reachedRef = useRef(step);
  const lastStep = useRef(step);
  const direction = step >= lastStep.current ? 1 : -1;
  const [plan, setPlan] = useState(1);
  const [selected, setSelected] = useState('conc');
  const [watchLead, setWatchLead] = useState(CONVERSATION_LEAD);
  const [tool, setTool] = useState('chat');
  const [picks, setPicks] = useState<Record<string, string>>(() =>
    Object.fromEntries(ROLES.map((role) => [role.id, role.detected])),
  );
  const [knowledge, setKnowledge] = useState<Record<string, boolean>>({});
  const [sops, setSops] = useState<Record<string, boolean>>({ sw: true, new: true, mfa: true, pw: true, mi: false });

  const shared = knowledgeShared(knowledge);
  const last = step >= FEED.length - 1;

  // A deep link or Back can land further along than we have tracked.
  useEffect(() => {
    lastStep.current = step;
    if (step > reachedRef.current) {
      reachedRef.current = step;
      setReached(step);
    }
  }, [step]);

  // Runs when the new step starts to enter, so the old one has already left:
  // scroll to the top and move focus to the heading so it is announced.
  function onStepEnter() {
    columnRef.current?.closest('.onb-shell-scroll')?.scrollTo(0, 0);
    const heading = columnRef.current?.querySelector('h1, h2');
    if (heading instanceof HTMLElement) heading.focus({ preventScroll: true });
  }

  function goTo(index: number) {
    if (index > reachedRef.current || index < 0 || index === step) return;
    navigate(`/studio/${FEED[index].id}`);
  }

  function continueFeed() {
    if (last) {
      navigate('/discover/overview');
      return;
    }
    const next = step + 1;
    reachedRef.current = Math.max(reachedRef.current, next);
    setReached(reachedRef.current);
    goTo(next);
  }

  const pane = FEED[step];

  return (
    <OnboardingShell
      stepKey={pane.id}
      columnRef={columnRef}
      direction={direction}
      onStepEnter={onStepEnter}
      bar={
        <BottomBar
          showBack={step > 0}
          onBack={() => goTo(step - 1)}
          steps={FEED.map((section) => ({ id: section.id, label: section.eyebrow }))}
          current={step}
          reached={reached}
          onSelect={goTo}
          continueLabel={last ? 'Go to Studio' : 'Continue'}
          onContinue={continueFeed}
          extra={
            pane.id === 'library'
              ? shared === 0
                ? 'Nothing shared yet'
                : `${shared} of ${knowledgeTotal()} collections shared`
              : undefined
          }
        />
      }
    >
      <OnboardingHeader
        title={pane.id === 'tools' ? 'Your Apps everywhere.' : `${pane.eyebrow}.`}
        accent={pane.id === 'tools' ? 'Apps' : undefined}
        description={
          pane.id === 'tools'
            ? 'Choose your app once, and every SOP and every worker uses it.'
            : pane.id === 'watch'
              ? watchLead
              : pane.lead
        }
        leadClassName={undefined}
        aside={pane.id === 'crew' ? <SegmentedControl options={PLANS} value={plan} onChange={setPlan} label="Plan" /> : undefined}
      />
      {pane.id === 'crew' ? (
        <Crew plan={plan} selected={selected} onSelect={setSelected} />
      ) : (
        <article className="onb-tour-card is-open">
          <div className="onb-tour-body">
            <SectionBody
              id={pane.id}
              plan={plan}
              onPlan={setPlan}
              selected={selected}
              onSelect={setSelected}
              onWatchLead={setWatchLead}
              tool={tool}
              onTool={setTool}
              picks={picks}
              onPick={(id, value) => setPicks((current) => ({ ...current, [id]: value }))}
              knowledge={knowledge}
              onKnowledge={(id) => setKnowledge((current) => ({ ...current, [id]: !current[id] }))}
              onReplaceKnowledge={setKnowledge}
              sops={sops}
              onSop={(id) => setSops((current) => ({ ...current, [id]: !current[id] }))}
              shared={shared}
            />
          </div>
        </article>
      )}
    </OnboardingShell>
  );
}

function SectionBody(props: {
  id: FeedId;
  plan: number;
  onPlan: (plan: number) => void;
  selected: string;
  onSelect: (id: string) => void;
  onWatchLead: (lead: string) => void;
  tool: string;
  onTool: (id: string) => void;
  picks: Record<string, string>;
  onPick: (id: string, value: string) => void;
  knowledge: Record<string, boolean>;
  onKnowledge: (id: string) => void;
  onReplaceKnowledge: (next: Record<string, boolean>) => void;
  sops: Record<string, boolean>;
  onSop: (id: string) => void;
  shared: number;
}) {
  if (props.id === 'watch') return <WatchItWork onLead={props.onWatchLead} />;
  if (props.id === 'tools') return <Tools tool={props.tool} onTool={props.onTool} picks={props.picks} onPick={props.onPick} />;
  return <Library knowledge={props.knowledge} onKnowledge={props.onKnowledge} onReplace={props.onReplaceKnowledge} />;
}

function jobGate(worker: ReturnType<typeof workerById>, index: number) {
  if (index < worker.plan[0]) return 'Growth';
  if (index < worker.plan[1]) return 'Pro';
  return 'Enterprise';
}

function Crew({ plan, selected, onSelect }: { plan: number; selected: string; onSelect: (id: string) => void }) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const chosen = workerById(selected);
  const included = chosen.plan[plan];
  const tiers = [
    TIERS[0],
    ...TIERS.filter((tier) => tier.id !== 'hear'),
    { id: 'biz' as const, name: 'Behind the scenes', detail: 'Work that doesn’t start with a request.' },
  ];

  function choose(id: string) {
    onSelect(id);
    setSheetOpen(true);
  }

  return (
    <>
        <Stagger className="onb-shell-main">
          {tiers.map((tier, tierIndex) => {
            const workers = WORKERS.filter((worker) => worker.tier === tier.id);
            return (
              <Item key={tier.id}>
              <SectionHeader
                titleId={`crew-${tier.id}`}
                title={tier.name}
                subtitle={tier.detail}
                connector={tierIndex > 0}
                count={workers.length}
              >
                {tier.id === 'hear' ? (
                  workers.map((worker) => (
                    <HeroCard
                      key={worker.id}
                      icon={WORKER_ICONS[worker.id]}
                      image={WORKER_ART[worker.id]}
                      title={worker.name}
                      description={worker.line}
                      badge="Start here"
                      meta={`${worker.plan[plan]} of ${worker.jobs.length} jobs on ${PLANS[plan]}`}
                      selected={selected === worker.id}
                      onSelect={() => choose(worker.id)}
                    />
                  ))
                ) : (
                  <div className="onb-shell-grid">
                    {workers.map((worker) => {
                      const live = workerOnPlan(worker, plan);
                      const status = live ? 'Not live' : worker.plan[2] ? 'Enterprise' : 'Not on plan';
                      return (
                        <ItemCard
                          key={worker.id}
                          icon={WORKER_ICONS[worker.id]}
                          image={WORKER_ART[worker.id]}
                          title={worker.name}
                          description={worker.line}
                          status={status}
                          meta={`${worker.plan[plan]} of ${worker.jobs.length} jobs`}
                          selected={selected === worker.id}
                          onSelect={() => choose(worker.id)}
                        />
                      );
                    })}
                  </div>
                )}
              </SectionHeader>
              </Item>
            );
          })}
        </Stagger>
        <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} label={`${chosen.name} jobs`}>
              <button type="button" className="onb-sheet-close" onClick={() => setSheetOpen(false)}>
                Close
              </button>
              <DetailPanel
                eyebrow={chosen.name}
                title="Jobs"
                description={`${included} of ${chosen.jobs.length} on ${PLANS[plan]}`}
                summary={included > 0 ? 'Included' : 'Not on this plan'}
                summaryTone={included > 0 ? 'success' : 'neutral'}
                rows={chosen.jobs.map((job, index) => {
                  const open = index < included;
                  return { id: job, label: job, status: open ? 'Included' : jobGate(chosen, index), included: open };
                })}
                footnote="Example data. Job counts come from the Digital Workforce model."
              />
        </Sheet>
    </>
  );
}

const APP_LOGOS: Record<string, string> = {
  Slack: logoSlack,
  'Microsoft Teams': logoTeams,
  'Microsoft Entra ID': logoEntra,
  Freshservice: logoFreshservice,
  'Freshservice on-call': logoFreshservice,
};

function appInitials(name: string) {
  const words = name.split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return name.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase();
}

function AppMark({ name }: { name: string }) {
  if (!name || name === 'None') return null;
  const logo = APP_LOGOS[name];
  return (
    <span className="onb-apps-mark" aria-hidden="true">
      {logo ? <img src={logo} alt="" /> : appInitials(name)}
    </span>
  );
}

function statusTone(source: string) {
  if (source.startsWith('Nothing')) return 'warning';
  if (source.startsWith('Matches')) return 'success';
  return 'info';
}

function Tools({
  onTool,
  picks,
  onPick,
}: {
  tool: string;
  onTool: (id: string) => void;
  picks: Record<string, string>;
  onPick: (id: string, value: string) => void;
}) {
  const found = ROLES.filter((role) => role.detected !== 'None').length;
  const [menu, setMenu] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [changed, setChanged] = useState<string | null>(null);
  const [flashKey, setFlashKey] = useState(0);
  const changedRole = ROLES.find((role) => role.id === changed);
  const changedCount = changed
    ? SOPS.filter((sop) => sop.steps.some((step) => step.includes(`{${changed}}`))).length
    : 0;
  const reduce = useReducedMotion();

  // Opening a menu moves focus to the current choice, like a native select.
  useEffect(() => {
    if (!menu) return;
    const id = window.requestAnimationFrame(() => {
      document.querySelector<HTMLElement>('.onb-apps-menu [aria-selected="true"]')?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(id);
  }, [menu]);

  // A click anywhere outside the open menu closes it.
  useEffect(() => {
    if (!menu) return;
    function onPointerDown(event: PointerEvent) {
      if (!(event.target instanceof Element) || !event.target.closest('.onb-apps-select')) setMenu(null);
    }
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [menu]);

  function onSelectKeys(event: KeyboardEvent<HTMLDivElement>, id: string) {
    const wrap = event.currentTarget;
    const trigger = wrap.querySelector<HTMLElement>('[aria-haspopup]');

    if (event.key === 'Escape' && menu === id) {
      event.stopPropagation();
      setMenu(null);
      trigger?.focus();
      return;
    }

    const moves = ['ArrowDown', 'ArrowUp', 'Home', 'End'];
    if (!moves.includes(event.key)) return;
    event.preventDefault();

    if (menu !== id) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') setMenu(id);
      return;
    }

    const options = Array.from(wrap.querySelectorAll<HTMLElement>('[role="option"]'));
    const at = options.indexOf(document.activeElement as HTMLElement);
    const next =
      event.key === 'Home' ? 0
      : event.key === 'End' ? options.length - 1
      : event.key === 'ArrowDown' ? Math.min(options.length - 1, at + 1)
      : Math.max(0, at - 1);
    options[next]?.focus();
  }

  function choose(id: string, value: string) {
    setMenu(null);
    window.requestAnimationFrame(() => document.getElementById(`apps-trigger-${id}`)?.focus({ preventScroll: true }));
    if (value === 'None') {
      setConfirmId(id);
      return;
    }
    setConfirmId(null);
    onPick(id, value);
    onTool(id);
    setChanged(id);
    setFlashKey((key) => key + 1);
  }

  return (
    <div className="onb-apps">
      <div className="onb-apps-col">
        <div className="onb-apps-intro">
          <span>We found {found} of your apps and set them up for you. Check that they're right.</span>
          {/* Dew's Tooltip renders in a portal and shifts to stay on screen. The old
              hand-built one hung 240px off the right edge of a phone, even while hidden. */}
          <Tooltip content="Changing an app here updates every SOP that uses it." placement="bottom-start">
            <button type="button" className="onb-apps-tip" aria-label="Changing an app here updates every SOP that uses it.">
              <Icon name="Help" size="sm" />
            </button>
          </Tooltip>
        </div>
        <div className="onb-apps-card">
          {ROLES.map((item) => {
            const chosen = picks[item.id] ?? item.detected;
            const tone = statusTone(item.source);
            return (
              <div key={item.id} className="onb-apps-row">
                <div className="onb-apps-copy">
                  <b>{item.name}</b>
                  <p>{item.detail}</p>
                  <p className={`onb-apps-status is-${tone}`}>{item.source}</p>
                </div>
                {confirmId === item.id ? (
                  <div className="onb-apps-confirm">
                    <span>Remove this app?</span>
                    <button
                      type="button"
                      onClick={() => {
                        onPick(item.id, 'None');
                        onTool(item.id);
                        setChanged(item.id);
                        setFlashKey((key) => key + 1);
                        setConfirmId(null);
                      }}
                    >
                      Remove
                    </button>
                    <button type="button" onClick={() => setConfirmId(null)}>
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="onb-apps-select" onKeyDown={(event) => onSelectKeys(event, item.id)}>
                    <button
                      type="button"
                      id={`apps-trigger-${item.id}`}
                      className={chosen === 'None' ? 'is-warn' : ''}
                      aria-haspopup="listbox"
                      aria-expanded={menu === item.id}
                      onClick={() => setMenu((current) => (current === item.id ? null : item.id))}
                    >
                      <span className="onb-apps-select-label">
                        {chosen === 'None' ? null : <AppMark name={chosen} />}
                        <span>{chosen === 'None' ? 'Not connected' : chosen}</span>
                      </span>
                      <Icon name="ChevronDown" size="sm" />
                    </button>
                    <AnimatePresence>
                      {menu === item.id ? (
                        <motion.ul
                          key="menu"
                          role="listbox"
                          aria-label={item.name}
                          className="onb-apps-menu"
                          style={{ transformOrigin: 'top right' }}
                          initial={reduce ? { opacity: 0 } : { opacity: 0, transform: 'translateY(-4px) scale(0.97)' }}
                          animate={
                            reduce
                              ? { opacity: 1, transition: { duration: 0.12 } }
                              : { opacity: 1, transform: 'translateY(0px) scale(1)', transition: enter }
                          }
                          exit={{ opacity: 0, transition: { duration: 0.1, ease: EASE_OUT } }}
                        >
                          {item.options.map((option) => (
                            <li key={option}>
                              <button
                                type="button"
                                role="option"
                                aria-selected={option === chosen}
                                onClick={() => choose(item.id, option)}
                              >
                                {option === 'None' ? null : <AppMark name={option} />}
                                <span>{option}</span>
                              </button>
                            </li>
                          ))}
                        </motion.ul>
                      ) : null}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      {changedRole ? <motion.div className="onb-apps-col is-side" initial={reduce ? { opacity: 0 } : { opacity: 0, transform: 'translateX(16px)' }} animate={reduce ? { opacity: 1 } : { opacity: 1, transform: 'translateX(0px)', transition: enter }}>
        <div className="onb-apps-card">
          {changedRole ? (
            <p className="onb-apps-change">
              Changing {changedRole.name} updates {changedCount} SOPs.
            </p>
          ) : null}
          <div className="onb-apps-scroll">
            {SOPS.map((sop) => (
              <section key={sop.id} className="onb-apps-sop">
                <h3>{sop.name}</h3>
                <ol>
                  {sop.steps.map((step) => (
                    <li key={step}>{renderStep(step, picks, changed, flashKey)}</li>
                  ))}
                </ol>
              </section>
            ))}
          </div>
        </div>
      </motion.div> : null}
    </div>
  );
}

function renderStep(step: string, picks: Record<string, string>, flash: string | null, flashKey: number) {
  const marked = step.replace(/\bA person\b/g, '{person}');
  const parts = marked.split(/(\{\w+\})/g);
  return parts.map((part, index) => {
    const token = part.match(/^\{(\w+)\}$/);
    if (!token) return <PlainStep key={`${part}-${index}`} text={part} />;
    if (token[1] === 'person') {
      return (
        <span key={`person-${index}`} className="onb-apps-chip is-person">
          a person
        </span>
      );
    }
    const value = picks[token[1]];
    const person = !value || value === 'None';
    const hot = flash === token[1];
    return (
      <span key={`${token[1]}-${hot ? flashKey : 'still'}`} className={`onb-apps-chip${person ? ' is-person' : ''}${hot ? ' is-flash' : ''}`}>
        {person ? null : <AppMark name={value} />}
        {person ? 'a person' : value}
      </span>
    );
  });
}

function PlainStep({ text }: { text: string }) {
  const bits = text.split(/(Freshservice)/g);
  return bits.map((bit, index) =>
    bit === 'Freshservice' ? (
      <span key={index} className="onb-apps-chip">
        <AppMark name="Freshservice" />
        Freshservice
      </span>
    ) : (
      <span key={index}>{bit}</span>
    ),
  );
}

type LibraryItem = { id: string; name: string; articles: number; sensitive: boolean };
type LibraryGroup = { group: string; items: LibraryItem[] };

const LIBRARY_SOURCES: {
  id: string;
  name: string;
  detail: string;
  image?: string;
  icon?: IconName;
  items: LibraryItem[];
}[] = [
  {
    id: 'gd',
    name: 'Google Drive',
    detail: 'Docs and folders',
    image: sourceDrive,
    items: [
      { id: 'gd1', name: 'Onboarding guides', articles: 18, sensitive: false },
      { id: 'gd2', name: 'Expense how-tos', articles: 11, sensitive: false },
    ],
  },
  {
    id: 'no',
    name: 'Notion',
    detail: 'Pages and team wikis',
    image: sourceNotion,
    items: [{ id: 'no1', name: 'Team wikis', articles: 24, sensitive: false }],
  },
  {
    id: 'cf',
    name: 'Confluence',
    detail: 'Another space',
    image: sourceConfluence,
    items: [{ id: 'cf1', name: 'Engineering how-tos', articles: 40, sensitive: false }],
  },
  {
    id: 'web',
    name: 'Website',
    detail: 'Public help pages',
    icon: 'GlobalInternet',
    items: [{ id: 'web1', name: 'Public help site', articles: 32, sensitive: false }],
  },
];

function Library({
  knowledge,
  onKnowledge,
  onReplace,
}: {
  knowledge: Record<string, boolean>;
  onKnowledge: (id: string) => void;
  onReplace: (next: Record<string, boolean>) => void;
}) {
  const [connected, setConnected] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [gapAdded, setGapAdded] = useState(false);
  const wait = useRef<number | undefined>(undefined);
  const reduce = useReducedMotion();

  useEffect(() => () => window.clearTimeout(wait.current), []);

  const groups: LibraryGroup[] = [
    ...KNOWLEDGE,
    ...LIBRARY_SOURCES.filter((source) => connected.includes(source.id)).map((source) => ({
      group: source.name,
      items: source.items,
    })),
  ];
  const collections = groups.flatMap((group) => group.items);
  const shared = collections.filter((item) => knowledge[item.id]).length;
  const articles = collections.reduce((sum, item) => sum + item.articles, 0);
  const sharedArticles = collections.reduce((sum, item) => sum + (knowledge[item.id] ? item.articles : 0), 0);

  function shareSafe() {
    const next: Record<string, boolean> = {};
    collections.forEach((item) => {
      next[item.id] = !item.sensitive;
    });
    onReplace(next);
  }

  function connect(id: string) {
    setBusy(id);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    wait.current = window.setTimeout(() => {
      setConnected((current) => (current.includes(id) ? current : [...current, id]));
      setBusy(null);
    }, reduce ? 0 : 700);
  }

  return (
    <div className="onb-lib">
      <div className="onb-lib-bar">
        <p>
          <b><AnimatedNumber value={shared} /> of {collections.length}</b> collections shared · <AnimatedNumber value={sharedArticles} /> of {fmt(articles)} articles
        </p>
        {shared ? (
          <TextButton variant="secondary" type="button" onClick={() => onReplace({})}>Turn all off</TextButton>
        ) : (
          <TextButton variant="primary" type="button" onClick={shareSafe}>Share everything except sensitive</TextButton>
        )}
        <div className="onb-lib-progress" aria-hidden="true">
          <motion.i
            initial={false}
            animate={{ transform: `scaleX(${collections.length ? shared / collections.length : 0})` }}
            transition={reduce ? { duration: 0 } : { duration: 0.32, ease: [0.77, 0, 0.175, 1] }}
          />
        </div>
      </div>
      <div className="onb-lib-grid">
        <div>
          {groups.map((group) => {
            const on = group.items.filter((item) => knowledge[item.id]).length;
            const groupArticles = group.items.reduce((sum, item) => sum + item.articles, 0);
            return (
              <section key={group.group} className="onb-lib-card">
                <header>
                  <div>
                    <b>{group.group}</b>
                    <span>
                      {group.items.length} collection{group.items.length === 1 ? '' : 's'} · {groupArticles} articles
                    </span>
                  </div>
                  <em className={on ? 'is-on' : ''}>{on} of {group.items.length} shared</em>
                </header>
                {group.items.map((item) => (
                  <SwitchRow
                    key={item.id}
                    title={item.name}
                    detail={`${item.articles} articles`}
                    badge={item.sensitive ? 'Sensitive' : undefined}
                    on={Boolean(knowledge[item.id])}
                    onToggle={() => onKnowledge(item.id)}
                  />
                ))}
              </section>
            );
          })}
          {gapAdded ? (
            <div className="onb-lib-gap is-done">
              <b>Added to your Home checklist</b>
            </div>
          ) : (
            <div className="onb-lib-gap">
              <div>
                <b>Nothing about Facilities</b>
                <span>23 requests last month had no article to answer them.</span>
              </div>
              <TextButton variant="secondary" type="button" onClick={() => setGapAdded(true)}>Add to my checklist</TextButton>
            </div>
          )}
        </div>
        <aside className="onb-lib-sources">
          <h3>Add another source</h3>
          <p>Knowledge somewhere else? Connect it, then choose what to share.</p>
          <ul>
            {LIBRARY_SOURCES.map((source) => {
              const on = connected.includes(source.id);
              return (
                <li key={source.id} className={on ? 'is-on' : ''}>
                  <span className="onb-lib-mark">
                    {source.image ? <img src={source.image} alt="" /> : source.icon ? <Icon name={source.icon} size="md" /> : null}
                  </span>
                  <span>
                    <b>{source.name}</b>
                    <span>
                      {on
                        ? `Connected · ${source.items.length} collection${source.items.length === 1 ? '' : 's'} found`
                        : source.detail}
                    </span>
                  </span>
                  {on ? (
                    <em>Connected</em>
                  ) : (
                    <TextButton variant="secondary" type="button" disabled={busy === source.id} onClick={() => connect(source.id)}>
                      {busy === source.id ? 'Connecting…' : 'Connect'}
                    </TextButton>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="onb-lib-note">Starter SOPs are already on, and your apps are set in Your connectors. You can change both later in Library.</p>
        </aside>
      </div>
    </div>
  );
}

function SwitchRow({
  title,
  detail,
  badge,
  badgeTone,
  on,
  disabled,
  onToggle,
}: {
  title: string;
  detail: string;
  badge?: string;
  badgeTone?: 'neutral';
  on: boolean;
  disabled?: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="onb-tour-switch">
      <div>
        <strong>{title}</strong>
        <span>
          {detail}
          {badge ? <em className={badgeTone === 'neutral' ? 'onb-sim-always' : 'onb-tour-sensitive'}>{badge}</em> : null}
        </span>
      </div>
      <Switch checked={on} onChange={onToggle} label={title} disabled={disabled} />
    </div>
  );
}

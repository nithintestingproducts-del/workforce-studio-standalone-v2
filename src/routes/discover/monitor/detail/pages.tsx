import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  aggregate, BASE, bandGlyph, bandKey, criteriaFor, fmt, groupByWorker, itemsOf, jobById, jobCriterionScores, JOBS, HUMAN_BASELINE, ticketsFor, PATH_BREAKDOWNS,
  PATH_NAMES, PATH_SUB, pathRows, QUESTIONS, QUESTION_KIND, QUESTION_OFFSETS, RUBRIC_VERSION, ticketsForJobs, typeName, WORKERS, workerStatus,
  type WorkerId,
} from './model';
import { Card, Change, Chip, Funnel, Kpi, LiveDot, PageShell, RankList, Ring, RubricLink, TicketList, WorkerBars, KpiStrip } from './parts';
import { useMonitor } from './store';

/** "You don't have access", for a worker, job or path the role cannot see. */
export function NoAccess() {
  return (
    <div className="mdt-card mdt-noaccess" role="alert">
      <p className="mdt-lock" aria-hidden="true">{'\u{1F512}'}</p>
      <h2>You don&apos;t have access</h2>
      <p>Ask the Worker builder / admin (Ravi Menon) for access.</p>
      <Link className="mdt-btn" to={BASE}>Go to your home screen</Link>
    </div>
  );
}

const QuestionRows = ({ w, jobs, sc }: { w: string; jobs: ReturnType<typeof useMonitor>['jobs']; sc: number }) => {
  const d = aggregate(jobs, sc);
  const u = jobs.some((f) => f.g);
  return (
    <div className="mpo-five">
      {QUESTIONS.map((f, p) => {
        const m = Math.min(5, d.s + QUESTION_OFFSETS[w][p]);
        return (
          <div key={f} className={`mpo-q${p === 3 && u ? ' is-gate' : ''}`}>
            <span className="mpo-note">{f} {'·'} {QUESTION_KIND[p]}</span>
            {p === 3 ? (
              <>
                <b className="mpo-qs">{u ? '⛔' : '✓'}</b>
                <span className={`mpo-chip is-${u ? 'bad' : 'ok'}`}>{u ? `${d.g} breach` : 'Passed'}</span>
              </>
            ) : (
              <>
                <b className="mpo-qs num">{fmt(m)}</b>
                <Chip s={m} />
              </>
            )}
          </div>
        );
      })}
    </div>
  );
};

/** `worker` lets a worker's own Performance page show this without the Monitor route; otherwise the id comes from the URL. */
export function WorkerPage({ worker, bare }: { worker?: string; /** Content only, for the live Performance page, which has its own header. */ bare?: boolean } = {}) {
  const params = useParams();
  const id = (worker ?? params.id) as string;
  const m = useMonitor();
  const { scope, jobs, sc, kind, to } = m;
  if (!WORKERS[id as WorkerId] || id === 'hu' || !scope.includes(id as WorkerId)) return <NoAccess />;
  const w = id as WorkerId;
  const l = jobs.filter((f) => f.w === w);
  return (
    <PageShell
      bare={bare}
      crumbs={[{ label: WORKERS[w].name }]}
      title={WORKERS[w].name}
      sub="Its score is built from the jobs below."
      actions={(
        <>
          <Link className="mdt-btn" to={`${BASE}/live/worker/${w}`}><LiveDot id={w} /> See it live</Link>
          <RubricLink w={w} />
        </>
      )}
    >
      {l.length ? (
        <>
          <KpiStrip jobs={l} label="Worker score" w={w} />
          {w === 'wc' && kind === 'tickets' ? (
            <Card title="The front door" note="Almost every request starts here. The Concierge resolves it in the conversation or creates a ticket and hands it on. Scores are end-to-end team scores; its own job scores are in Jobs below.">
              <Funnel />
            </Card>
          ) : null}
          <Card title="The five questions" note="Same five for every job. Trust is a gate, not a weight." aside={<RubricLink w={w} label="What's checked?" />}>
            <QuestionRows w={w} jobs={l} sc={sc} />
          </Card>
          <Card title="Jobs" note="Open a job to see each criterion against its target.">
            <div className="mpo-scroll">
              <table className="mpo-tbl">
                <thead>
                  <tr><th>Job</th><th>Type</th><th className="n">Score</th><th className="n">Change</th><th className="n">Items</th><th>Status</th><th /></tr>
                </thead>
                <tbody>
                  {l.map((f) => (
                    <tr key={f.id}>
                      <td><Link to={to(`/job/${f.id}`)}><b>{f.n}</b></Link></td>
                      <td className="mpo-muted">{typeName(f.t)}</td>
                      <td className="n num"><b>{fmt(f.s)}</b></td>
                      <td className="n"><Change c={f.c} /></td>
                      <td className="n num">{itemsOf(f, sc)}</td>
                      <td>{f.g ? <span className="mpo-chip is-bad">{'⛔'} Gate breached</span> : <Chip s={f.s} />}</td>
                      <td className="n mpo-muted">{'›'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      ) : (
        <p className="mpo-muted">This Worker has no {kind === 'knowledge' ? 'knowledge' : 'requester'} work in this period.</p>
      )}
    </PageShell>
  );
}

const EDIT_AREA: Record<string, 'incident' | 'request' | 'knowledge'> = { incident: 'incident', request: 'request', knowledge: 'knowledge' };
export function JobPage() {
  const id = useParams().id ?? '';
  const m = useMonitor();
  const { scope, sc, to } = m;
  const job = jobById(id, m.scenario);
  if (!job || !scope.includes(job.w)) return <NoAccess />;
  const rows = ticketsForJobs([job], m.scenario);
  const area = EDIT_AREA[job.t];
  const canEdit = !!area && area !== 'knowledge';
  const d = jobCriterionScores(job.s);
  const u = [0, 0, 0, 0];
  rows.forEach((r) => {
    u[Math.min(3, Math.max(0, Math.floor(r.step.s) - 1))]++;
  });
  const f = u.map((x, g) => x + [1, 3, 9, 14][g]);
  const p = Math.max(...f);
  const names = criteriaFor(job);
  return (
    <PageShell
      crumbs={[{ label: WORKERS[job.w].name, to: to(`/worker/${job.w}`) }, { label: job.n }]}
      title={job.n}
      sub={`${WORKERS[job.w].name} · ${typeName(job.t)} · rubric v${RUBRIC_VERSION[job.t]}`}
    >
      <div className="mpo-kpis">
        <Kpi tone="hero" label="Job score">
          <div className="mpo-row" style={{ gap: 16 }}>
            <Ring score={job.s} size={112} sw={10} declining={m.scenario === 'issue' && job.c <= -0.5} />
            <div className="mpo-col">
              <Change c={job.c} />
              <span className="mpo-note">{itemsOf(job, sc)} items scored</span>
            </div>
          </div>
        </Kpi>
        <article className="mpo-kpi is-tint mpo-span2">
          <span className="mpo-kpi-lbl">Where the scores fall</span>
          <div className="mpo-hist" role="img" aria-label={`Tickets per score band: ${f.join(', ')}`}>
            {f.map((x, g) => (
              <div key={g}>
                <span className="num">{x}</span>
                <i style={{ height: `${(x / p) * 70}%` }} className={g < 2 ? 'is-warn' : ''} />
                <span>{['1–2', '2–3', '3–4', '4–5'][g]}</span>
              </div>
            ))}
          </div>
        </article>
        <Kpi tone={job.g ? 'bad' : 'tint'} label="Trust gate">
          <p className="mpo-val">{job.g ? `⛔ ${job.g}` : '✓ Passed'}</p>
          <span className="mpo-note">{job.g ? 'An alert went to your digest recipients' : 'No breaches this period'}</span>
        </Kpi>
      </div>
      <Card
        title="How this score is made"
        note="Each criterion against its target."
        aside={canEdit ? <RubricLink w={job.w} label="Change these criteria" /> : <span className="mpo-chip">{'\u{1F512}'} View only</span>}
      >
        {names.map((nm, g) => (
          <div className="mpo-crit" key={nm}>
            <div>
              <b>{nm}</b>
              <div className="mpo-note">{QUESTIONS[g]} {'·'} {QUESTION_KIND[g]}</div>
            </div>
            {g === 3 ? (
              <span className="mpo-note">Target: 0 breaches</span>
            ) : (
              <span className="mpo-track">
                <i style={{ width: `${((d[g] - 1) / 4) * 100}%` }} className={`is-${bandKey(d[g])}`} />
                <u style={{ left: '75%' }} />
              </span>
            )}
            <b className="num" style={{ textAlign: 'right' }}>
              {g === 3 ? (job.g ? <span className="mpo-chip is-bad">{'⛔'} {job.g}</span> : <span className="mpo-chip is-ok">{'✓'} Passed</span>) : fmt(d[g])}
            </b>
          </div>
        ))}
        <p className="mpo-legend">{'▎'} Target 4.0 {'·'} Edits apply to new items only</p>
      </Card>
      <Card title="Tickets to look at" note="Lowest scores and gate failures first.">
        <TicketList rows={rows.slice(0, 8).map((r) => ({ id: r.t.id, topic: r.t.topic, s: r.step.s, gate: r.step.gate, low: r.step.low, step: r.t.steps.indexOf(r.step) }))} />
      </Card>
    </PageShell>
  );
}

export function PathPage() {
  const e = Number(useParams().id);
  const m = useMonitor();
  const { jobs, sc, kind, withHuman, visible, to } = m;
  if (![0, 1, 2].includes(e)) return <NoAccess />;
  const l = pathRows(jobs, sc, withHuman, kind, undefined, m.scenario);
  const d = l.find((x) => x.i === e) ?? { v: 0, s: NaN };
  const total = l.reduce((x, g) => x + g.v, 0) || 1;
  const tickets = ticketsFor(m.scenario).filter((x) => x.chain.p === e && visible(x.chain) && (kind === 'knowledge' ? x.type === 'knowledge' : x.type !== 'knowledge'))
    .sort((x, g) => Number(g.gate) - Number(x.gate) || x.s - g.s)
    .slice(0, 6);
  const onPath = jobs.filter((x) => x.a[e] > 0).map((x) => ({ ...x, v: (x.v * x.a[e]) / (x.a[0] + x.a[1] + x.a[2] || 1), s: x.s + (e === 1 ? 0.1 : 0) }));
  const diff = d.s - HUMAN_BASELINE;
  return (
    <PageShell crumbs={[{ label: PATH_NAMES[e] }]} title={PATH_NAMES[e]} sub={PATH_SUB[e]}>
      <div className="mpo-kpis">
        <Kpi tone="hero" label="Path score">
          <div className="mpo-row" style={{ gap: 16 }}>
            <Ring score={d.s} size={112} sw={10} />
            <div className="mpo-col">
              <span className="mpo-note">{d.v.toLocaleString()} items</span>
              <span className="mpo-note">{Math.round((d.v / total) * 100)}% of all work</span>
            </div>
          </div>
        </Kpi>
        <Kpi tone="tint" label="Against the human baseline">
          <p className="mpo-val num">{e === 2 ? 'Baseline' : Number.isNaN(d.s) ? '–' : `${diff >= 0 ? '+' : ''}${diff.toFixed(1)}`}</p>
          <span className="mpo-note">Human scores {HUMAN_BASELINE.toFixed(1)}</span>
        </Kpi>
        <article className="mpo-kpi is-tint mpo-span2">
          <span className="mpo-kpi-lbl">Other paths</span>
          <div className="mpo-col">
            {l.filter((x) => x.i !== e).map((x) => (
              <Link key={x.i} className="mpo-go" to={to(`/path/${x.i}`)}>{x.n} {'·'} {fmt(x.s)} on {x.v} items {'›'}</Link>
            ))}
          </div>
        </article>
      </div>
      {e !== 2 ? <Card title="Workers on this path"><WorkerBars jobs={onPath} /></Card> : null}
      {PATH_BREAKDOWNS[e].map((x) => (
        <Card key={x.title} title={x.title}><RankList rows={x.rows} sc={sc} note={x.note} /></Card>
      ))}
      {tickets.length ? (
        <Card title="Tickets to look at">
          <TicketList rows={tickets.map((x) => ({ id: x.id, topic: x.topic, s: x.s, gate: x.gate, low: x.low }))} />
        </Card>
      ) : null}
    </PageShell>
  );
}

export function IntakePage() {
  return (
    <PageShell crumbs={[{ label: 'Where requests go' }]} title="Where requests go" sub="Every request enters through the Employee Concierge. Each box shows how many items, and how well they were handled.">
      <Card title="From request to closed" note="Each score is the team score for those items, end to end. Open any box for the team, Worker or path behind it.">
        <Funnel />
      </Card>
    </PageShell>
  );
}

export function JobsPage() {
  const { jobs, sc, to } = useMonitor();
  const [below, setBelow] = useState(false);
  const rows = [...jobs].sort((a, l) => a.s - l.s).filter((a) => !below || a.s < 4);
  return (
    <PageShell crumbs={[{ label: 'Every job' }]} title="Every job" sub="Jobs scoring 4.0 or more are on target. Lowest first.">
      <div>
        <div className="mpf-seg" role="group" aria-label="Show">
          <button type="button" aria-pressed={!below} onClick={() => setBelow(false)}>All jobs</button>
          <button type="button" aria-pressed={below} onClick={() => setBelow(true)}>Below target</button>
        </div>
      </div>
      <div className="mpo-card mpo-scroll" style={{ padding: 0 }}>
        <table className="mpo-tbl">
          <thead>
            <tr><th>Job</th><th>Worker</th><th>Type</th><th className="n">Score</th><th className="n">Change</th><th className="n">Items</th><th>Status</th><th /></tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.id}>
                <td><Link to={to(`/job/${a.id}`)}><b>{a.n}</b></Link></td>
                <td>{WORKERS[a.w].name}</td>
                <td className="mpo-muted">{typeName(a.t)}</td>
                <td className="n num"><b>{fmt(a.s)}</b></td>
                <td className="n"><Change c={a.c} /></td>
                <td className="n num">{itemsOf(a, sc)}</td>
                <td>
                  {a.g ? <span className="mpo-chip is-bad">{'⛔'} Gate breached</span> : <span className={`mpo-chip is-${bandKey(a.s)}`}>{bandGlyph(a.s)} {a.s >= 4 ? 'On target' : 'Below target'}</span>}
                </td>
                <td className="n mpo-muted">{'›'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PageShell>
  );
}

export function QuestionsPage() {
  const { jobs, sc, to } = useMonitor();
  const groups = groupByWorker(jobs);
  return (
    <PageShell crumbs={[{ label: 'The five questions' }]} title="The five questions" sub="Every score is built from the same five questions. Trust is a gate, not a weight.">
      <section className="mpo-card mpo-scroll">
        <table className="mpo-mx">
          <thead>
            <tr>
              <th />
              {QUESTIONS.map((o, i) => <th key={o}>{o}<div className="mpo-mx-sub">{QUESTION_KIND[i]}</div></th>)}
              <th>Score</th>
            </tr>
          </thead>
          <tbody>
            {Object.keys(groups).map((o) => {
              const i = aggregate(groups[o], sc);
              const st = workerStatus(groups[o], sc);
              return (
                <tr key={o}>
                  <td className="rl"><Link to={to(`/worker/${o}`)}>{WORKERS[o as WorkerId].name}</Link></td>
                  {QUESTIONS.map((a, l) => {
                    if (l === 3) return <td key={a} className={i.g ? 'is-bad' : 'is-ok'}>{i.g ? `⛔ ${i.g}` : '✓'}</td>;
                    const d = Math.min(5, i.s + QUESTION_OFFSETS[o][l]);
                    return <td key={a} className={`is-${bandKey(d)}`}>{bandGlyph(d)} {fmt(d)}</td>;
                  })}
                  <td className={`is-${st.k === 'bad' ? 'bad' : bandKey(i.s)}`}>{fmt(i.s)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="mpo-legend">Open a Worker for its jobs. {'★'} Strong {'·'} {'●'} On track {'·'} {'▲'} Needs attention {'·'} {'⛔'} Gate breached</p>
      </section>
    </PageShell>
  );
}

export { JOBS };

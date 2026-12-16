import { useState } from 'react';
import WorkerCard from '../WorkerCard';
import { workers } from '../data';
import { teamWorkerIds, workerBios, type WorkerBio } from './bios';
import { formatCount, type TicketAnalysis } from './ticketAnalysis';
import type { StepperId } from './types';

const STEPS: { id: Exclude<StepperId, 'done'>; label: string }[] = [
  { id: 'welcome', label: 'Welcome' },
  { id: 'tickets', label: 'Your tickets' },
  { id: 'recommendation', label: 'Recommendation' },
  { id: 'deploy', label: 'Deploy' },
];

function stepIndex(stage: StepperId) {
  if (stage === 'done') return STEPS.length;
  return STEPS.findIndex((step) => step.id === stage);
}

export default function WorkerPanel({
  stage,
  focusedId,
  pinnedId,
  lit,
  deployed,
  selectedWorkers,
  analysis,
  scanned,
  sheet,
  onPin,
  onUnpin,
  onCloseSheet,
}: {
  stage: StepperId;
  focusedId: string | null;
  pinnedId: string | null;
  lit: ReadonlySet<string>;
  deployed: boolean;
  selectedWorkers: Record<string, boolean>;
  analysis: TicketAnalysis;
  scanned: boolean;
  sheet: boolean;
  onPin: (id: string) => void;
  onUnpin: () => void;
  onCloseSheet: () => void;
}) {
  const [pulseId, setPulseId] = useState('');
  const shownId = pinnedId ?? focusedId;
  const bio = shownId ? workerBios[shownId as WorkerBio['id']] : undefined;
  const current = stepIndex(stage);
  const team = teamWorkerIds
    .map((id) => workers.find((worker) => worker.id === id))
    .filter((worker) => worker != null);

  return (
    <aside className={`onb-conv-panel${sheet ? ' is-sheet' : ''}`} aria-label="Workers">
      {sheet ? (
        <button type="button" className="onb-conv-sheet-close" onClick={onCloseSheet}>
          Close
        </button>
      ) : null}
      <ol className="onb-conv-stepper">
        {STEPS.map((step, index) => {
          const state = index < current ? 'is-done' : index === current ? 'is-on' : '';
          return (
            <li key={step.id} className={state} aria-current={index === current ? 'step' : undefined}>
              {step.label}
            </li>
          );
        })}
      </ol>
      <div className="onb-conv-cards" role="list">
        {team.map((worker) => (
          <WorkerCard
            key={worker.id}
            worker={worker}
            selected={(pinnedId ?? focusedId) === worker.id}
            pulsing={pulseId === worker.id}
            onSelect={() => onPin(worker.id)}
            onHowItWorks={() => {
              onPin(worker.id);
              setPulseId(worker.id);
            }}
            onUncheck={onUnpin}
            onPulseEnd={() => setPulseId('')}
          />
        ))}
      </div>
      <div className="onb-conv-bio">
        {bio ? (
          <Bio
            bio={bio}
            status={statusFor(bio.id, { lit, deployed, selectedWorkers, stage })}
            forYou={forYourTeam(bio, analysis, scanned)}
          />
        ) : (
          <>
            <p className="onb-conv-kicker">Worker bio</p>
            <h2 className="onb-conv-bio-title">Meet the team</h2>
            <p className="onb-conv-role">Each worker has one job, and they pass work between them.</p>
            <p className="onb-conv-role">
              As we talk, each worker’s bio appears here: what they do, what they never do alone, and how to start
              them. Click any worker to read it now. Nothing here interrupts the conversation.
            </p>
          </>
        )}
      </div>
    </aside>
  );
}

function statusFor(
  id: string,
  flags: {
    lit: ReadonlySet<string>;
    deployed: boolean;
    selectedWorkers: Record<string, boolean>;
    stage: StepperId;
  },
) {
  const picked = flags.selectedWorkers[id];
  const index = stepIndex(flags.stage);
  if (flags.deployed && picked) return 'Deployed · setting up';
  if (index >= 2 && picked) return 'Selected';
  if (flags.lit.has(id)) return 'Introduced';
  return 'Waiting to be introduced';
}

function forYourTeam(bio: WorkerBio, analysis: TicketAnalysis, scanned: boolean) {
  if (!scanned) return null;
  if (bio.id === 'resolver') {
    return `Example data. Would take ${formatCount(analysis.coveredTickets)} tickets a month from your queue, about ${formatCount(analysis.coveredHours)} hours of agent time: ${analysis.coveredNames}.`;
  }
  return bio.forYou ?? null;
}

function Bio({ bio, status, forYou }: { bio: WorkerBio; status: string; forYou: string | null }) {
  return (
    <>
      <p className="onb-conv-kicker">Worker bio</p>
      <h2 className="onb-conv-bio-title">{workers.find((worker) => worker.id === bio.id)?.name}</h2>
      <p className="onb-conv-status">{status}</p>
      <p className="onb-conv-role">{bio.role}</p>
      {forYou ? (
        <section className="onb-conv-box">
          <h3>For your team</h3>
          <p>{forYou}</p>
        </section>
      ) : null}
      <section className="onb-conv-box">
        <h3>What it does</h3>
        <ul>
          {bio.does.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
      <section className="onb-conv-box">
        <h3>What it won’t do on its own</h3>
        <ul>
          {bio.never.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
      <section className="onb-conv-box">
        <h3>To begin</h3>
        <ul>
          {bio.begin.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
    </>
  );
}

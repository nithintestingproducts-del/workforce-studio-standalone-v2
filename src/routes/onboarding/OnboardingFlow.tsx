import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { TextButton } from '@freshworks/dew-components';
import TourFeed from './tour/TourFeed';
import { FEED } from './tour/model';
import WorkersWelcome from './WorkersWelcome';
import DigitsSimulationStep from './v23/steps/DigitsSimulationStep';
import { studioMark, workers } from './data';
import './onboarding.css';

type Stage = 'welcome' | 'tour';

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export default function OnboardingFlow() {
  const navigate = useNavigate();
  const { step: stepParam } = useParams();
  const urlHasStep = FEED.some((item) => item.id === stepParam);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [stage, setStage] = useState<Stage>(urlHasStep ? 'tour' : 'welcome');
  const [welcomeLeaving, setWelcomeLeaving] = useState(false);
  const [selectedWorkerId, setSelectedWorkerId] = useState(workers[0].id);
  const worker = workers.find((item) => item.id === selectedWorkerId) ?? workers[0];

  useEffect(() => {
    headingRef.current?.focus();
  }, [stage]);

  // The tour step is in the URL (/studio/:step). Following a link, or the
  // browser's Back button from the first step, moves the stage with it.
  useEffect(() => {
    if (urlHasStep && stage === 'welcome') setStage('tour');
    if (!urlHasStep && stage === 'tour') setStage('welcome');
  }, [urlHasStep, stage]);

  // A step that no longer exists (an old /studio/crew link, say) goes to the welcome.
  useEffect(() => {
    if (stepParam && !urlHasStep) navigate('/studio', { replace: true });
  }, [stepParam, urlHasStep, navigate]);

  // The last tour step is a self-contained V23 screen with its own full-page
  // chrome (its own header, no shared back/dots/footer), so it bypasses the
  // onboarding shell entirely.
  if (stepParam === 'sim') return <DigitsSimulationStep />;

  function beginTour() {
    const firstStep = `/studio/${FEED[0].id}`;
    if (prefersReducedMotion()) {
      setStage('tour');
      navigate(firstStep);
      return;
    }
    setWelcomeLeaving(true);
    window.setTimeout(() => {
      setWelcomeLeaving(false);
      setStage('tour');
      navigate(firstStep);
    }, 600);
  }

  return (
    <div className={`onb${stage === 'welcome' ? ' is-hero' : ''}${stage === 'tour' ? ' is-tour' : ''}`}>
      <header className="onb-header">
        <img src={studioMark} alt="" width={28} height={28} />
        <p className="onb-wordmark">Freshworks Studio</p>
      </header>

      <main className="onb-main">
        {stage === 'welcome' ? (
          <WorkersWelcome
            headingRef={headingRef}
            leaving={welcomeLeaving}
            selectedId={worker.id}
            onSelect={setSelectedWorkerId}
            onConfirm={(id) => {
              setSelectedWorkerId(id);
              beginTour();
            }}
          />
        ) : null}

        {stage === 'tour' && <TourFeed />}
      </main>

      {stage === 'welcome' && (
        <footer className="onb-footer">
          <div className="onb-footer-inner is-center" style={{ maxWidth: 1048 }}>
            <TextButton variant="primary" type="button" onClick={beginTour}>
              Start with {worker.name}
            </TextButton>
          </div>
        </footer>
      )}
    </div>
  );
}

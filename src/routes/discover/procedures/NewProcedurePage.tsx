import { useRef, useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { IconButton, TextButton } from '@freshworks/dew-components';
import { workerIdFromSlug } from '../../../lib/studio';
import { Crumbs } from './Crumbs';
import { useDemoVersion } from './demoVersion';
import { START_CHIPS } from './examples';
import { step } from './model';
import { createProcedure } from './store';
import { editProcedurePath, proceduresPath } from './paths';
import './procedures.css';

/**
 * The first screen of a new procedure: a blank page to say what you want to automate, in your own words. Generate takes you to the
 * editor with the assistant already drafting it, so you carry on by talking to it and editing the result.
 */
export function NewProcedurePage() {
  const { agentId } = useParams();
  const worker = workerIdFromSlug(agentId);
  const [version] = useDemoVersion();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const box = useRef<HTMLTextAreaElement>(null);
  if (!worker) return <Navigate to="/discover/overview" replace />;
  if (version !== 'postweb') return <Navigate to={`/discover/agents/${agentId}/jobs`} replace />;

  const generate = () => {
    const prompt = text.trim();
    if (!prompt) return;
    const id = createProcedure({ worker, job: params.get('job') ?? 'Custom', name: 'Untitled skill', blocks: [step('')] });
    navigate(editProcedurePath(worker, id), { state: { prompt } });
  };

  return (
    <div className="pr-new">
      <Crumbs />
      <section className="pr-new-card" aria-label="New skill">
        <span className="pr-new-glow" aria-hidden="true" />
        <div className="pr-new-back"><IconButton size="default" withBackground iconName="ArrowLeft" aria-label="Back to Skills" onClick={() => navigate(proceduresPath(worker))} /></div>
        <div className="pr-new-body">
          <p className="pr-new-eyebrow">New skill</p>
          <h1>What would you like to automate?</h1>
          <p className="pr-new-sub">Describe it in plain language, build it step by step, or start from something you've already made.</p>
          <div className="pr-prompt-frame">
            <div className="pr-prompt-box">
              <textarea ref={box} autoFocus aria-label="What would you like to automate?" placeholder="For example: When an employee asks for a laptop, find out what they need, check what they already have and send it to their manager for approval." value={text} onChange={(event) => setText(event.target.value)}
                onKeyDown={(event) => { if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) { event.preventDefault(); generate(); } }} />
              <div className="pr-prompt-foot">
                <span className="pr-prompt-tools"><IconButton size="default" withBackground iconName="Attachment" aria-label="Attach a file" disabled /><IconButton size="default" withBackground iconName="Microphone" aria-label="Speak" disabled /></span>
                <TextButton variant="primary" type="button" prefixIcon="AiResponse" suffixIcon="ArrowRight" disabled={!text.trim()} onClick={generate}>Generate skill</TextButton>
              </div>
            </div>
          </div>
          <div className="pr-try">
            <span>Or try one of these</span>
            {START_CHIPS.map((chip) => <TextButton key={chip.label} variant="secondary" type="button" onClick={() => { setText(chip.prompt); box.current?.focus(); }}>{chip.label}</TextButton>)}
          </div>
        </div>
      </section>
    </div>
  );
}

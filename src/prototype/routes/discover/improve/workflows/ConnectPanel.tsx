import { useEffect, useRef, useState } from 'react';
import { TextButton } from '@freshworks/dew-components';
import { Check } from './shared';
import { isLink } from './connectWorkflow';

/*
  V1: "Set it up". Improve cannot create the workflow, so you build it in Workflow Automator (or the Knowledge base) with the steps above, then
  connect it. Two steps: 1 build and activate it there, 2 paste its link, check it, confirm. Pasting a link finds it straight away, and after
  opening the builder, coming back offers a link on the clipboard (never takes it).
*/

type Props = {
  article: boolean;
  worker: string;
  title: string;
  steps: string[];
  onOpen: () => void;
  onConnect: (link: string) => void;
};

const letter = (i: number) => String.fromCharCode(97 + i);

export function ConnectPanel({ article, worker, title, steps, onOpen, onConnect }: Props) {
  const where = article ? 'Knowledge base' : 'Workflow Automator';
  const noun = article ? 'article' : 'workflow';
  const unit = article ? 'sections' : 'steps';
  const count = steps.filter((item) => item.trim()).length;

  const [step, setStep] = useState(0); // 0: build it, 1: connect it
  const [link, setLink] = useState('');
  const [found, setFound] = useState(false);
  const [error, setError] = useState(false);
  const [offer, setOffer] = useState('');
  const away = useRef(false);

  const find = (value: string) => {
    if (!isLink(value)) {
      setError(true);
      return;
    }
    setLink(value.trim());
    setError(false);
    setFound(true);
    setStep(1);
  };

  // Opening the builder copies the steps, then waits for you to come back. On return a link on the clipboard is offered.
  const open = async () => {
    const text = steps.filter((item) => item.trim()).map((item, i) => `${i + 1}. ${item}`).join('\n');
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* refused: the steps are on screen to select */
    }
    away.current = true;
    onOpen();
  };

  useEffect(() => {
    const back = async () => {
      if (!away.current || document.visibilityState === 'hidden') return;
      try {
        const text = (await navigator.clipboard.readText()).trim();
        if (isLink(text)) {
          away.current = false;
          setOffer(text);
        }
      } catch {
        /* no permission: the field still works */
      }
    };
    document.addEventListener('visibilitychange', back);
    window.addEventListener('focus', back);
    return () => {
      document.removeEventListener('visibilitychange', back);
      window.removeEventListener('focus', back);
    };
  }, []);

  const build = [
    `Open ${where} and create a new ${noun}.`,
    `Add the ${count} ${count === 1 ? unit.replace(/s$/, '') : unit} above, in the same order.`,
    `${article ? 'Publish' : 'Activate'} the ${noun} there. Nothing changes for requesters until you do.`,
  ];

  const offerBar = offer ? (
    <div className="wfx-clip" role="status">
      <span>Use the link you copied?</span>
      <code>{offer}</code>
      <TextButton variant="primary" type="button" onClick={() => find(offer)}>
        Use it
      </TextButton>
      <TextButton variant="link" type="button" onClick={() => setOffer('')}>
        No
      </TextButton>
    </div>
  ) : null;

  return (
    <section className="wfx-setup" aria-label="Set it up">
      <header className="wfx-setup-head">
        <div>
          <h3>Set it up</h3>
          <p>Two steps. {worker} starts using the {noun} once it is connected.</p>
        </div>
        <span className="wfx-setup-pill">Step {step + 1} of 2</span>
      </header>

      <ol className="wfx-track">
        <li className={`wfx-tstep${step === 0 ? ' is-now' : ' is-done'}`}>
          <span className="wfx-tdot">{step === 0 ? 1 : <Check />}</span>
          <div className="wfx-tbody">
            <div className="wfx-thead">
              <h4>
                Build and {article ? 'publish' : 'activate'} the {noun} in {where}
              </h4>
              {step === 1 ? (
                <TextButton variant="link" type="button" onClick={() => setStep(0)}>
                  Edit
                </TextButton>
              ) : null}
            </div>
            {step === 0 ? (
              <>
                <ol className="wfx-sub">
                  {build.map((text, i) => (
                    <li key={text}>
                      <span className="wfx-sdot">{letter(i)}</span>
                      <span>{text}</span>
                    </li>
                  ))}
                </ol>
                {offerBar}
                <div className="wfx-actrow">
                  <TextButton variant="primary" type="button" onClick={open}>
                    Open {where}
                  </TextButton>
                  <TextButton variant="secondary" type="button" onClick={() => setStep(1)}>
                    I’ve {article ? 'published' : 'activated'} it
                  </TextButton>
                </div>
              </>
            ) : (
              <p className="wfx-tnote">Built and {article ? 'published' : 'activated'} in {where}.</p>
            )}
          </div>
        </li>

        <li className={`wfx-tstep${step === 1 ? ' is-now' : ''}`}>
          <span className="wfx-tdot">2</span>
          <div className="wfx-tbody">
            <div className="wfx-thead">
              <h4>Connect it to {worker}</h4>
            </div>
            {step === 1 ? (
              <>
                <div className="wfx-sbox">
                  <div className={`wfx-srow${found ? ' is-done' : ' is-now'}`}>
                    <span className="wfx-sdot">{found ? <Check /> : 'a'}</span>
                    <div>
                      <b>Paste the {noun} link</b>
                      {found ? (
                        <p className="wfx-slink">{link}</p>
                      ) : (
                        <>
                          <p>Copy the {article ? 'published' : 'active'} {noun}’s link from {where}.</p>
                          {offerBar}
                          <div className="wfx-connect-row">
                            <label className="wfx-linkfield">
                              <span className="wfx-vh">{article ? 'Article' : 'Workflow'} link</span>
                              <input
                                type="url"
                                value={link}
                                placeholder={`Paste the ${noun} link`}
                                aria-invalid={error}
                                onChange={(event) => {
                                  setLink(event.target.value);
                                  setError(false);
                                }}
                                onPaste={(event) => {
                                  const pasted = event.clipboardData.getData('text');
                                  if (isLink(pasted)) {
                                    event.preventDefault();
                                    find(pasted);
                                  }
                                }}
                                onKeyDown={(event) => event.key === 'Enter' && find(link)}
                              />
                            </label>
                            <TextButton variant="secondary" type="button" disabled={!link.trim()} onClick={() => find(link)}>
                              Find {noun}
                            </TextButton>
                          </div>
                          {error ? <p className="wfx-linkerr" role="alert">That does not look like a link. Copy it from the address bar of the {noun}.</p> : null}
                        </>
                      )}
                    </div>
                  </div>

                  <div className={`wfx-srow${found ? ' is-done' : ''}`}>
                    <span className="wfx-sdot">{found ? <Check /> : 'b'}</span>
                    <div>
                      <b>Check the {noun}</b>
                      {found ? <p>{title}. {count} {count === 1 ? unit.replace(/s$/, '') : unit}, {article ? 'published' : 'active'}.</p> : null}
                    </div>
                  </div>

                  <div className={`wfx-srow${found ? ' is-now' : ''}`}>
                    <span className="wfx-sdot">c</span>
                    <div>
                      <b>Confirm and connect</b>
                      {found ? (
                        <>
                          <p>Improve follows it from now on, so time won back and Tracking start.</p>
                          <div className="wfx-actrow">
                            <TextButton variant="primary" type="button" onClick={() => onConnect(link)}>
                              Connect to {worker}
                            </TextButton>
                            <TextButton
                              variant="link"
                              type="button"
                              onClick={() => {
                                setFound(false);
                                setLink('');
                              }}
                            >
                              Use a different link
                            </TextButton>
                          </div>
                        </>
                      ) : null}
                    </div>
                  </div>
                </div>
                <div>
                  <TextButton variant="link" type="button" onClick={() => setStep(0)}>
                    Back
                  </TextButton>
                </div>
              </>
            ) : (
              <button type="button" className="wfx-skip" onClick={() => setStep(1)}>
                Already built it? Paste the link
              </button>
            )}
          </div>
        </li>
      </ol>
    </section>
  );
}

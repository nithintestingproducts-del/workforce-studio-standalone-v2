import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '@freshworks/dew-components';
import { useDiscover } from './DiscoverShell';
import { assistantPrompts, setupAssistantSuggestions } from './data';
import { IMPROVE_SUGGESTIONS, improveAnswer } from './home/improve';
import { HOME_SUGGESTIONS, homeAnswer } from './home/studio';
import assistantFreddy from '../../assets/discover/overview/assistant-freddy.svg';

type ChatMessage = { id: string; role: 'user' | 'assistant' | 'typing'; text: string };

function reducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export default function AssistantPanel({ closing = false }: { closing?: boolean }) {
  const { closeAssistant, assistantContext, pendingQuestion, askToken, focusInsight, home } = useDiscover();
  const navigate = useNavigate();
  const inputId = useId();
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const setupMode = assistantContext === 'setup-step-1';
  const homeMode = assistantContext === 'home';
  const improveMode = assistantContext === 'improve';
  const workerMode = assistantContext === 'worker';
  const studioMode = homeMode || improveMode;
  const workerPrompts = focusInsight === 'live'
    ? ['How is it doing?', 'What should I fix first?', 'Why did requests go to people?']
    : ['What does it need to go live?', 'What happens if I go live now?', 'What is a digital worker?'];
  const seenAsk = useRef(0);

  useEffect(() => {
    setMessages([]);
    setDraft('');
    seenAsk.current = 0;
  }, [assistantContext]);

  const pushReply = (text: string) => {
    setMessages((prev) => [...prev, { id: `${Date.now()}-${prev.length}`, role: 'assistant', text }]);
  };

  const askHome = (text: string) => {
    const question = text.trim();
    if (!question) return;
    const reply = improveMode
      ? improveAnswer(question, home, focusInsight ?? undefined)
      : homeAnswer(question, home, focusInsight ?? undefined);
    const userId = `u-${Date.now()}`;
    const typingId = `t-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      { id: userId, role: 'user', text: question },
      { id: typingId, role: 'typing', text: '…' },
    ]);
    const wait = reducedMotion() ? 0 : 400;
    window.setTimeout(() => {
      setMessages((prev) =>
        prev.map((message) =>
          message.id === typingId ? { ...message, role: 'assistant', text: reply } : message,
        ),
      );
    }, wait);
  };

  useEffect(() => {
    if (!studioMode || !pendingQuestion || askToken === seenAsk.current) return;
    seenAsk.current = askToken;
    askHome(pendingQuestion);
    // askHome closes over the latest home snapshot for this question.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [askToken, studioMode, pendingQuestion]);

  const askWorker = (text: string) => {
    const question = text.trim();
    if (!question) return;
    const answers: Record<string, string> = {
      'What does it need to go live?': 'Knowledge, the apps its workflows use, sign-in, a handoff, a simulation, and one channel.',
      'What happens if I go live now?': 'It starts answering for the audience you chose. You can pause it, and the first week is for checking it.',
      'What is a digital worker?': 'A worker that takes a job from start to finish, and hands it on with a brief when it can’t.',
      'How is it doing?': 'Look at hours back, what it solved in chat, and what still went to a person.',
      'What should I fix first?': 'Start with the suggestion that returns the most hours, then the article people keep reopening.',
      'Why did requests go to people?': 'It hands over when knowledge is off, an app is missing, or the step is set to ask you first.',
    };
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: question },
      { id: `a-${Date.now()}`, role: 'assistant', text: answers[question] ?? 'I’ll answer from this worker’s setup, knowledge, and what it did.' },
    ]);
  };

  const onSuggestion = (id: string) => {
    const item = setupAssistantSuggestions.find((s) => s.id === id);
    if (!item) return;
    pushReply(item.reply);
    if (item.action === 'navigate' && item.to) {
      window.setTimeout(() => navigate(item.to), 200);
    }
  };

  return (
    <aside className={`dsc-assistant m-slide-x${closing ? ' is-closing' : ''}${setupMode ? ' is-setup' : ''}`} aria-label="AI Assistant">
      <header className="dsc-assistant-header">
        <div className="dsc-assistant-heading">
          {setupMode ? (
            <button type="button" className="dsc-icon-btn" aria-label="Back" onClick={closeAssistant}>
              <Icon name="ChevronLeft" size="sm" />
            </button>
          ) : null}
          <h2 className="dsc-assistant-title">{setupMode ? 'Ask AI' : studioMode || workerMode ? 'Ask Studio' : 'AI Assistant'}</h2>
        </div>
        <div className="dsc-assistant-actions">
          <button type="button" className="dsc-icon-btn" aria-label="Chat history">
            <Icon name="Analyze" size="md" />
          </button>
          <button
            type="button"
            className="dsc-icon-btn"
            aria-label="New chat"
            onClick={() => setMessages([])}
          >
            <Icon name="Plus" size="md" />
          </button>
          <button type="button" className="dsc-icon-btn" aria-label="Collapse assistant" onClick={closeAssistant}>
            <Icon name="CollapseSidebar" size="md" />
          </button>
        </div>
      </header>

      <div className="dsc-assistant-body">
        {setupMode && messages.length === 0 ? (
          <div className="dsc-assistant-setup-empty">
            <div className="dsc-assistant-mark">
              <img src={assistantFreddy} alt="" width={48} height={48} />
            </div>
          </div>
        ) : null}

        {studioMode && messages.length === 0 ? (
          <p className="dsc-assistant-empty">Hi Nithin. Ask me about your crew, an insight, or what to do next.</p>
        ) : null}

        {workerMode && messages.length === 0 ? (
          <p className="dsc-assistant-empty">Ask about this worker, what it needs, or what it did.</p>
        ) : null}

        {!setupMode && !studioMode && !workerMode && messages.length === 0 ? (
          <p className="dsc-assistant-empty">Ask anything about this agent, its traffic, or recommended fixes.</p>
        ) : null}

        {homeMode ? <p className="dsc-assistant-context">Looking at Home</p> : null}
        {improveMode ? <p className="dsc-assistant-context">Looking at Improve</p> : null}
        {workerMode ? <p className="dsc-assistant-context">{focusInsight === 'live' ? 'Looking at a live worker' : 'Looking at setup'}</p> : null}

        {messages.length > 0 ? (
          <ul className="dsc-assistant-messages">
            {messages.map((m) => (
              <li key={m.id} className={`dsc-assistant-message${m.role === 'user' ? ' is-user' : ''}`}>
                {m.role === 'typing' ? <span className="dsc-assistant-typing">…</span> : m.text}
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {setupMode && messages.length === 0 ? (
        <div className="dsc-assistant-suggestions">
          {setupAssistantSuggestions.map((s) => (
            <button
              key={s.id}
              type="button"
              className="dsc-assistant-suggestion"
              onClick={() => onSuggestion(s.id)}
            >
              <span className="dsc-assistant-suggestion-icon">
                <Icon
                  name={s.icon}
                  size="md"
                  color="var(--color-text-brand, #003fd2)"
                />
              </span>
              <span className="dsc-assistant-suggestion-copy">
                <span className="dsc-assistant-suggestion-title">{s.title}</span>
                <span className="dsc-assistant-suggestion-sub">{s.subtitle}</span>
              </span>
            </button>
          ))}
        </div>
      ) : null}

      {studioMode ? (
        <div className="dsc-assistant-prompts">
          {(improveMode ? IMPROVE_SUGGESTIONS : HOME_SUGGESTIONS).map((prompt) => (
            <button key={prompt} type="button" className="dsc-assistant-prompt" onClick={() => askHome(prompt)}>
              <Icon name="AiResponse" size="sm" color="var(--color-text-brand, #003fd2)" />
              <span>{prompt}</span>
            </button>
          ))}
        </div>
      ) : null}

      {workerMode ? (
        <div className="dsc-assistant-prompts">
          {workerPrompts.map((prompt) => (
            <button key={prompt} type="button" className="dsc-assistant-prompt" onClick={() => askWorker(prompt)}>
              <Icon name="AiResponse" size="sm" color="var(--color-text-brand, #003fd2)" />
              <span>{prompt}</span>
            </button>
          ))}
        </div>
      ) : null}

      {!setupMode && !studioMode && !workerMode ? (
        <div className="dsc-assistant-prompts">
          {assistantPrompts.map((prompt) => (
            <button
              key={prompt.id}
              type="button"
              className="dsc-assistant-prompt"
              onClick={() => setDraft(prompt.label)}
            >
              <Icon name="AiResponse" size="sm" color="var(--color-text-brand, #003fd2)" />
              <span>{prompt.label}</span>
            </button>
          ))}
        </div>
      ) : null}

      <form
        className="dsc-assistant-composer"
        onSubmit={(e) => {
          e.preventDefault();
          const text = draft.trim();
          if (!text) return;
          if (studioMode) askHome(text);
          else if (workerMode) askWorker(text);
          else pushReply(`Got it. I’ll look into “${text}” for this setup.`);
          setDraft('');
        }}
      >
        <label className="sr-only" htmlFor={inputId}>
          Ask the assistant
        </label>
        <input
          id={inputId}
          className="dsc-assistant-input"
          placeholder="Ask me anything"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button type="submit" className="dsc-assistant-send" aria-label="Send">
          <Icon name="ArrowUp" size="sm" color="#ffffff" />
        </button>
      </form>
    </aside>
  );
}

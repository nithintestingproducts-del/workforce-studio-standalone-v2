/* Past conversations with the AI Assistant, behind an icon at the top left of the Overview. The icon slides a panel in from the
   left that pushes the page over (it is part of the layout, not an overlay): New chat at the top, then every chat, newest first. */
import { AnimatePresence, motion } from 'motion/react';
import { IconButton, TextButton } from '@freshworks/dew-components';
import { EASE_OUT, useReducedMotion } from '../../onboarding/motion';
import { whenText, type Chat } from './chats';
import './ask-chat.css';

export function ConversationsToggle({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  /* Closed, it says what it opens ("Conversations"); open, it is a plain collapse icon. */
  if (open) {
    return <IconButton iconName="CollapseSidebar" size="default" withBackground={false} aria-label="Hide conversations" aria-expanded aria-controls="ovl-chats" onClick={onToggle} />;
  }
  return (
    <TextButton variant="secondary" size="mini" prefixIcon="ExpandSidebar" aria-label="Show conversations" aria-expanded={false} aria-controls="ovl-chats" onClick={onToggle}>
      Conversations
    </TextButton>
  );
}

export function ChatsPanel({ open, chats, current, onOpen, onNew }: {
  open: boolean; chats: Chat[]; current?: string; onOpen: (id: string) => void; onNew: () => void;
}) {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.aside
          key="chats"
          id="ovl-chats"
          className="chats"
          aria-label="Conversations"
          initial={reduce ? { opacity: 0 } : { opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0, transition: { duration: reduce ? 0.12 : 0.26, ease: EASE_OUT } }}
          exit={reduce ? { opacity: 0, transition: { duration: 0.1 } } : { opacity: 0, x: -16, transition: { duration: 0.16, ease: EASE_OUT } }}
        >
          <header className="chats-head"><h2>Conversations</h2></header>
          <TextButton variant="secondary" size="mini" prefixIcon="Plus" onClick={onNew}>New conversation</TextButton>
          {chats.length ? (
            <ul className="chats-list">
              {chats.map((c) => (
                <li key={c.id}>
                  <button type="button" className="chats-item" aria-current={c.id === current ? 'true' : undefined} onClick={() => onOpen(c.id)}>
                    <span>{c.title}</span>
                    <small>{whenText(c.updatedAt)}</small>
                  </button>
                </li>
              ))}
            </ul>
          ) : <p className="chats-empty">No conversations yet. Ask anything on the Overview and it is saved here.</p>}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

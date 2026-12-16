import type { CSSProperties } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Avatar, Check } from '../components/Graph';
import { DUR, enter, useReduce } from '../motion';
import { concierge, customer, ticket } from '../story.config';

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

/*
  The Slack-style message card used in scene 1 (arrival) and scene 7 (handback).
  It borrows the look of a chat message, not Slack's branding.

  `reply` (0 to 1) eases the Concierge's threaded reply in. The reply's space
  is reserved from the start, so the card never changes height.
*/
export function SlackCard({ reply, resolved }: { reply?: number; resolved?: boolean }) {
  const reduce = useReduce();
  return (
    <div className="frost slack" role="group" aria-label={`Message from ${customer.name} in ${ticket.channel}`}>
      <div className="slack-head">
        <span className="slack-channel">{ticket.channel}</span>
        <span className="slack-badge">
          <AnimatePresence initial={false} mode="popLayout">
            {resolved ? (
              <motion.span
                key="resolved"
                className="status is-done"
                initial={{ opacity: 0, scale: reduce ? 1 : 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: (reduce ? DUR.reducedFade : 420) / 1000, ease: EASE_OUT }}
              >
                <Check /> {ticket.resolvedBadge}
              </motion.span>
            ) : (
              <motion.span
                key="ticket"
                className="slack-ticket num"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: reduce ? 1 : 0.96 }}
                transition={{ duration: 0.24, ease: EASE_OUT }}
              >
                {ticket.id}
              </motion.span>
            )}
          </AnimatePresence>
        </span>
      </div>
      <div className="slack-msg">
        <Avatar actor={customer} size="lg" />
        <div>
          <div className="slack-meta">
            <b>{customer.name}</b>
            <span className="num">{ticket.time}</span>
          </div>
          <p className="slack-text">{ticket.message}</p>
        </div>
      </div>
      {reply !== undefined ? (
        <div className="slack-thread" style={enter(reply, reduce, { rise: 10 })} aria-hidden={reply < 0.5}>
          <Avatar actor={concierge} />
          <div>
            <div className="slack-meta">
              <b>{concierge.name}</b>
              <span>in thread</span>
            </div>
            <p className="slack-reply">{ticket.reply}</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** A blurred older message, stacked behind the live one. */
export function GhostCard({ text, depth, style }: { text: string; depth: number; style?: CSSProperties }) {
  return (
    <div className="frost slack-ghost" aria-hidden="true" style={{ ...style, filter: `blur(${depth}px)` }}>
      <span className="slack-ghost-dot" />
      {text}
    </div>
  );
}

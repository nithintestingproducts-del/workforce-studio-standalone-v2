# Conversation logs: what a log shows

The agreed structure for the Logs list and the log detail. The prototype follows it in
`src/routes/discover/logs/` (data in `conversations.ts`).

## The list

One row per conversation. These columns only:

| Column | What it holds |
|---|---|
| Time | When the conversation started |
| Conversation ID | The conversation, not the ticket (`#4821`) |
| Title | What the employee asked, in a few words |
| Requester | The employee |
| Status | `Resolved` or `Escalated`. No Closed, Handed over or Guardrail values |

## The detail: three message types

1. **Employee message.** What the employee sent.
2. **Worker message.** What a digital worker sent back, facing the employee. It can list the points the reply covered.
3. **Internal processing.** The work between two messages, which the employee never sees. It is collapsed to one line and opens to show its steps.

There are no other message types.

## Every step has four parts

| Part | Example |
|---|---|
| Worker | Ticket Resolver |
| Job | Incident Deflection |
| Tools | Freshservice knowledge base, Microsoft Entra ID (no Internal or External tag) |
| Tool metadata | `Searched for: parental leave, primary caregiver, 2025` · `Closest article: Parental Leave (2023)` |

Skills are not shown.

## The sequence of work

Employee Concierge receives the request and hands it on. Then Ticket Resolver searches the knowledge base, and the jobs that follow run, including resolution jobs. Each of these is a step, in the order it happened.

## A handoff to a person

- The last internal step says which **group** now has it (for example "Handed the question to HR Operations"). It never names a person: the worker only knows the group it handed over to, not who in that group picked it up.
- There is no explanation note about why. The employee-facing reply says it.
- Then one worker message tells the employee a person will reply.
- Then the conversation ends ("Escalated to HR Operations").

Nothing the person does afterwards is part of the log.

## Not shown anywhere in a log

These elements are not shown:

- the Inbound tag
- an Internal or External tag on a tool
- the name of a person who took a handoff
- confidence scores
- judgement or escalation decisions
- root cause
- the trace summary (duration, tokens, cost)

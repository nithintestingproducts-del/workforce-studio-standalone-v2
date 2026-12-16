/** Freshworker's three jobs and their skills, as the designer wrote them (my-digit prototype). The icon names are files in assets/discover/skill-icons. */
type Skill = { n: string; d: string; i: string; c?: 'ts' | 'x'; h?: 1 };
type Job = { n: string; d: string; s: Skill[] };

export const MC_JOBS: Job[] = [
  {
    "n": "Context briefing",
    "d": "Get me up to speed with the context of the ticket",
    "s": [
      {
        "n": "Summary Generator",
        "d": "Creates a concise summary of a ticket and its conversation, so an agent can pick it up quickly.",
        "i": "fig-summary",
        "c": "ts"
      },
      {
        "n": "Requester Profile",
        "d": "Shows who raised the ticket: their role, devices and recent tickets.",
        "i": "fig-translate"
      },
      {
        "n": "Translator",
        "d": "Translate incoming tickets and replies instantly.",
        "i": "fig-translate"
      },
      {
        "n": "Sentiment Analysis",
        "d": "Know how requesters feel across the ticket lifecycle so agents can act before issues escalate.",
        "i": "fig-sentiment",
        "c": "x"
      }
    ]
  },
  {
    "n": "Resolution guidance",
    "d": "Guide me with what to do",
    "s": [
      {
        "n": "Ask AI",
        "d": "Answers the agent’s questions about the ticket, from knowledge and past tickets.",
        "i": "fig-article-change",
        "h": 1
      },
      {
        "n": "Root Cause Analysis",
        "d": "Reads similar resolved tickets, finds the likely root cause and outlines the steps other agents used to fix it.",
        "i": "fig-root-cause"
      },
      {
        "n": "Similar Ticket Suggester",
        "d": "Identify similar tickets so agents can draw parallels and resolve faster.",
        "i": "fig-similar-ticket"
      },
      {
        "n": "Initiating Change Suggester",
        "d": "Identify the changes that initiate an incident.",
        "i": "fig-article-change"
      },
      {
        "n": "Similar Change Suggester",
        "d": "Identify similar changes so agents can plan better and close faster.",
        "i": "fig-similar-change"
      }
    ]
  },
  {
    "n": "Offload busywork",
    "d": "Help me close the ticket faster",
    "s": [
      {
        "n": "Reply Suggester",
        "d": "Get contextual replies for your tickets so you can avoid writing from scratch.",
        "i": "fig-reply",
        "c": "x"
      },
      {
        "n": "Writing Assistant",
        "d": "Polish your message by picking the right tone and rephrasing for clarity.",
        "i": "fig-writing"
      },
      {
        "n": "Ticket Field Suggester",
        "d": "Auto-fill ticket fields with relevant values.",
        "i": "fig-ticket-field",
        "c": "x"
      },
      {
        "n": "Resolution Note Generator",
        "d": "Generate resolution notes for tickets, capturing key details, insights, and resolution steps.",
        "i": "fig-resolution-note",
        "c": "x"
      },
      {
        "n": "Post Incident Report Generator",
        "d": "Generate post-incident reports for resolved incidents.",
        "i": "fig-resolution-note"
      }
    ]
  }
];


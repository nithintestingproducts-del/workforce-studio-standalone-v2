# Jobs and skills · from the Digits prototype

Source: Digits · Freshservice admin prototype (Claude artifact), Jobs tab of each Digit, read 25 Oct 2026. Tool column shows what the prototype names; "Built in" means no external tool. Where the prototype says "Needs a tool", the tool shown is my placeholder.

## Employee Concierge

### 1. Intent Understanding · 8 skills
Works out what the employee wants, in natural language on any channel, and asks only what it needs to route it.

| # | Skill | What it does | Tool |
|---|---|---|---|
| 1 | Identify intent and goal | Reads the message, single or multi-turn, and turns it into the outcome the employee wants. | Built in |
| 2 | Separate needs into goals | Splits independent asks into separate goals, each with its own state, and decides which to handle first. | Built in |
| 3 | Tell new from follow-up | Tells a new intent apart from a follow-up, status check, correction or cancellation on work already under way. | Built in |
| 4 | Rank Digits by confidence | Scores each Digit against the goal using its card, and nominates more than one in descending order of confidence. | Built in |
| 5 | Check who it’s for | Assumes the employee, and confirms when someone else is mentioned. | Built in |
| 6 | Ask clarifying questions | Asks only what it needs to pick the right Digit. | Built in |
| 7 | Detect a new goal | Recognises when a message is a different goal, not a continuation of the current one. | Built in |
| 8 | Collect default properties | Gets the employee’s email and the channel for every conversation, automatically or by asking. | Built in |

### 2. Context Retrieval · 6 skills
Gathers who the employee is, what they asked before and what is already in progress, so nothing is asked twice.

| # | Skill | What it does | Tool |
|---|---|---|---|
| 1 | Resolve one identity | Recognises the same employee on Slack, Teams and the portal as one person. | Built in |
| 2 | Remember past conversations | Remembers earlier conversations, so a returning employee doesn’t start a duplicate goal or ticket. | Built in |
| 3 | Keep channels in sync | Carries the conversation, goal and task state across a channel switch with no repeating. | Built in |
| 4 | Pre-fill from context | Collects only what the employee must supply, and fills in everything else from what it already knows. | Built in |
| 5 | Keep each goal’s context apart | Holds separate context and routing state for every goal in the same conversation. | Built in |
| 6 | Resume a suspended goal | Picks a paused goal back up correctly, even in a different session or channel. | Built in |

### 3. Worker Orchestration · 6 skills
Plans the work, hands each step to the right Digit with context, follows through, and re-plans when something changes.

| # | Skill | What it does | Tool |
|---|---|---|---|
| 1 | Plan the work | Builds a single- or multi-step plan: which Digits, and whether one after another, at once, or branching on an earlier result. | Built in |
| 2 | Find the right Digit | Chooses between Ticket Resolver, Hardware Handler and Software Handler, best match first. | Built in |
| 3 | Hand over with context | Passes the conversation so far, the employee’s email and the channel. The Digit collects anything else, such as asset details, itself. | Freshservice · Assign to group |
| 4 | Keep goal and task state | Tracks every level: the goal, the Digit working on it and the step it is waiting on, so state is never lost. | Built in |
| 5 | Follow the work through | Stays with the Digit until it finishes, and keeps the employee informed along the way. | Built in |
| 6 | Re-plan or switch Digit | Re-plans when a Digit fails, times out or the employee’s real need turns out to be different. Misrouted work goes to the next best Digit. | Built in |

### 4. Requester Engagement · 13 skills
Carries questions and answers between the employee and the Digits, keeps them informed, and brings in a person when needed.

| # | Skill | What it does | Tool |
|---|---|---|---|
| 1 | Relay Digit questions | Asks the employee on a Digit’s behalf, in natural conversation: missing information, confirmations and attachments. | Built in |
| 2 | Match replies to the right goal | Matches each reply to the goal and task that asked for it when several are in progress, and returns the answer to the Digit. | Built in |
| 3 | Explain the outcome | Turns a Digit’s result into a clear message for the employee before sending it. | Built in |
| 4 | Decide when to hand off | Hands off only when no Digit can be chosen after clarifying. A Digit that can’t finish hands over by itself. | Built in |
| 5 | Create the ticket with full context | Creates the ticket at hand-off, the only time Concierge creates one, and puts the whole conversation into it so the agent never asks the employee to repeat themselves. | Freshservice · Create ticket |
| 6 | Keep the employee informed | Tells the employee who has the request and what happens next, during and after the hand-off. | Built in |
| 7 | Answer status questions | Explains where a request stands in plain language. | Freshservice · Get tickets |
| 8 | List open requests | Shows each open ticket with a short summary and status. | Freshservice · Get tickets |
| 9 | Poll ticket status | Checks the ticket in Freshservice on demand, or while it is open. | Freshservice · Get tickets |
| 10 | Send proactive updates | Pushes an update when a ticket changes status, needs an approval or gets a new comment. | Freshservice · Add note |
| 11 | Confirm resolution | Asks the employee to confirm it worked before closing. | Built in |
| 12 | Collect feedback | Asks for a rating after a request ends. | Built in |
| 13 | Close idle conversations | Wraps up conversations the employee has stopped replying to. | Built in |

## Ticket Resolver

### 1. Incident Deflection · 2 skills
Answer employee questions from known fixes before an incident is created.

| # | Skill | What it does | Tool |
|---|---|---|---|
| 1 | Find similar tickets | Looks for resolved tickets with the same symptoms and suggests the fix that worked. | Freddy Copilot · Find similar tickets |
| 2 | Search knowledge sources | Looks for a matching fix in the articles and runbooks you’ve connected. | Freshservice KB |

### 2. Context Enrichment · 4 skills
Classify, prioritise and summarise the incident.

| # | Skill | What it does | Tool |
|---|---|---|---|
| 1 | Suggest ticket fields | Suggests values for ticket fields such as urgency, impact, priority, group and category. | Freddy Copilot · Suggest ticket fields |
| 2 | Summarise the ticket | Writes a short summary of the conversation so diagnosis starts with context. | Freddy Copilot · Summarise the ticket |
| 3 | Detect sentiment | Labels how the requester feels so urgent frustration is spotted early. | Freshservice · Detect sentiment |
| 4 | Flag SLA risk | Warns when the time left is short for the work remaining. It flags a ticket when 20% of its SLA time is left. | Freshservice · Read SLA |

### 3. Incident Diagnosis · 3 skills
Find the likely cause from similar tickets, changes and past fixes.

| # | Skill | What it does | Tool |
|---|---|---|---|
| 1 | Find similar tickets | Surfaces past tickets with similar context. | Freddy Copilot · Find similar tickets |
| 2 | Find related changes | Highlights recent changes that may have caused the incident. | Freddy Copilot · Find related changes |
| 3 | Identify the likely cause | Reads similar resolved tickets, names the likely root cause and outlines the steps that fixed it. | Freddy Copilot · Identify the likely cause |

### 4. Incident Resolution · 6 skills
Apply the fix through your tools, within policy.

| # | Skill | What it does | Tool |
|---|---|---|---|
| 1 | Select resolution path | Pick the documented fix to apply. | Freshservice KB |
| 2 | Fix account access | Unlock accounts, reset passwords or MFA. | Workflows · Reset password |
| 3 | Fix device state | Push profiles or restart services on the device. | Workflows · Re-push VPN profile |
| 4 | Run workflow and track | Run your Freshservice workflow, including approvals. | Workflows · Reset password |
| 5 | Write resolution notes | Records the steps taken and the cause, for audit and for the next agent. | Freddy Copilot · Write resolution notes |
| 6 | Hand over to a person | Hands over by itself, with the full conversation and what it tried, when it can’t finish. Sends misrouted work back to Employee Concierge. | Freshservice · Assign to group |

### 5. Human assist · 14 skills · add-on, off for agents
Freddy AI Copilot for your human agents. It is an add-on for Freshservice. Each capability is turned on in AI Agent Studio, under AI Copilot.

| # | Skill | What it does | Tool |
|---|---|---|---|
| 1 | Ticket summariser | Creates a concise summary of a ticket and its conversation, so an agent can pick it up quickly. | Freddy Copilot · Ticket summariser |
| 2 | Resolution notes generator | Drafts internal resolution notes for auditability and handoffs. | Freddy Copilot · Resolution notes generator |
| 3 | Post incident report generator | Produces a structured report after a major incident. | Freddy Copilot · Post incident report generator |
| 4 | Test case generator | Generates test cases from the issue context. | Freddy Copilot · Test case generator |
| 5 | Reply suggester | Suggests replies drawn from your knowledge base articles, to speed up responses. | Freddy Copilot · Reply suggester |
| 6 | Multilingual reply suggester | Generates replies in several languages for global teams. | Freddy Copilot · Multilingual reply suggester |
| 7 | Writing assistant | Improves the tone, clarity and grammar of an agent’s message. | Freddy Copilot · Writing assistant |
| 8 | Similar ticket suggester | Surfaces earlier tickets with similar context, for faster resolution. | Freddy Copilot · Similar ticket suggester |
| 9 | Resolution insights | Reads similar resolved tickets, finds the likely root cause and outlines the steps other agents used to fix it. | Freddy Copilot · Resolution insights |
| 10 | Intelligent related changes | Highlights recent changes that may have caused an incident, and links related changes and incidents for root cause analysis. | Freddy Copilot · Intelligent related changes |
| 11 | Field autofill suggester | Recommends values for ticket fields, to cut manual updates. | Freddy Copilot · Field autofill suggester |
| 12 | Translator | Translates ticket content so agents can read it in their own language. | Freddy Copilot · Translator |
| 13 | Help article generator | Creates draft knowledge articles from ticket context. | Freddy Copilot · Help article generator |
| 14 | Knowledge content recommendations | Suggests relevant knowledge content while troubleshooting. | Freddy Copilot · Knowledge content recommendations |

## Software Handler

### 1. Request Validation · 6 skills
Match the software, check policy and licences, create the service request.

| # | Skill | What it does | Tool |
|---|---|---|---|
| 1 | Extract request details | Software, request type, device and reason. | Built in |
| 2 | Identify software model | Match to a managed software record; installed or SaaS. | Freshservice ITAM · Identify software model |
| 3 | Verify requester | Active employee; owns the device for installs. | Directory · Look up person |
| 4 | Check existing installs and duplicates | Already has access? Duplicate request? | Freshservice ITAM · Check existing installs |
| 5 | Create service request | Raises the request from your service catalog, with the employee as requester. | Freshservice Service Catalog · Create service request |
| 6 | Check entitlement, policy and licences | Read your software policy and the licence count. | Freshservice KB |

### 2. Fulfillment Planning · 2 skills
Choose a workflow that can actually do the work.

| # | Skill | What it does | Tool |
|---|---|---|---|
| 1 | Find candidate workflows | Search workflows exposed to this Digit. | Workflows · Licence request |
| 2 | Score and check route | Needs a device or identity action in the workflow. | Built in |

### 3. Fulfillment Execution · 2 skills
Run approval and provisioning, create the installation record.

| # | Skill | What it does | Tool |
|---|---|---|---|
| 1 | Run workflow and track | Run the workflow through approval and provisioning. | Workflows · Licence request |
| 2 | Create installation record | Record the install or seat against the licence. | Freshservice ITAM · Create installation record |

### 4. Fulfillment Verification · 4 skills
Verify the result, set the install active, close.

| # | Skill | What it does | Tool |
|---|---|---|---|
| 1 | Verify outcome | Account active, or install present on the device. | Intune · Read install status |
| 2 | Update installation record | Mark active with user, device and version. | Freshservice ITAM · Update installation record |
| 3 | Confirm and close | Ask the employee to confirm, then close. | Built in |
| 4 | Hand over to a person | Hands over by itself, with the full conversation and what it tried, when it can’t finish. Sends misrouted work back to Employee Concierge. | Freshservice · Assign to group |

### 5. Human assist · 11 skills · add-on, off for agents
Freddy AI Copilot for your human agents. It is an add-on for Freshservice. Each capability is turned on in AI Agent Studio, under AI Copilot.

| # | Skill | What it does | Tool |
|---|---|---|---|
| 1 | Ticket summariser | Creates a concise summary of a ticket and its conversation, so an agent can pick it up quickly. | Freddy Copilot · Ticket summariser |
| 2 | Resolution notes generator | Drafts internal resolution notes for auditability and handoffs. | Freddy Copilot · Resolution notes generator |
| 3 | Reply suggester | Suggests replies drawn from your knowledge base articles, to speed up responses. | Freddy Copilot · Reply suggester |
| 4 | Multilingual reply suggester | Generates replies in several languages for global teams. | Freddy Copilot · Multilingual reply suggester |
| 5 | Writing assistant | Improves the tone, clarity and grammar of an agent’s message. | Freddy Copilot · Writing assistant |
| 6 | Similar ticket suggester | Surfaces earlier tickets with similar context, for faster resolution. | Freddy Copilot · Similar ticket suggester |
| 7 | Resolution insights | Reads similar resolved tickets, finds the likely root cause and outlines the steps other agents used to fix it. | Freddy Copilot · Resolution insights |
| 8 | Field autofill suggester | Recommends values for ticket fields, to cut manual updates. | Freddy Copilot · Field autofill suggester |
| 9 | Translator | Translates ticket content so agents can read it in their own language. | Freddy Copilot · Translator |
| 10 | Help article generator | Creates draft knowledge articles from ticket context. | Freddy Copilot · Help article generator |
| 11 | Knowledge content recommendations | Suggests relevant knowledge content while troubleshooting. | Freddy Copilot · Knowledge content recommendations |

Coming soon: Remove access and reclaim licences

## Hardware Handler

### 1. Request Validation · 6 skills
Understand the request, check entitlement, create the service request.

| # | Skill | What it does | Tool |
|---|---|---|---|
| 1 | Extract request details | Item, quantity, location and reason. | Built in |
| 2 | Identify asset class | Map the item to a device, asset, part or consumable. | Freshservice ITAM · Identify asset class |
| 3 | Verify requester | Active employee, role, location, manager; new hire match. | Directory · Look up person |
| 4 | Check duplicates and limits | Open requests for the same item; request caps. | Built in |
| 5 | Create service request | Raises the request from your service catalog, with the employee as requester. | Freshservice Service Catalog · Create service request |
| 6 | Check entitlement and policy | Read the asset policy to decide allowed, needs approval or not allowed. | Freshservice KB |

### 2. Fulfillment Planning · 2 skills
Choose one of your workflows, or hand to a person.

| # | Skill | What it does | Tool |
|---|---|---|---|
| 1 | Find candidate workflows | Search your exposed workflows for the best fits. | Workflows · New laptop request |
| 2 | Score and select | Pick the top one only if it clears your threshold and margin. | Built in |

### 3. Fulfillment Execution · 3 skills
Run approval and stock, reserve the asset, prepare the handover.

| # | Skill | What it does | Tool |
|---|---|---|---|
| 1 | Run workflow and track | Run the workflow and follow approval and each step. | Workflows · New laptop request |
| 2 | Reserve asset | Hold a matching asset in stock at the right location. | Freshservice ITAM · Reserve asset |
| 3 | Prepare fulfilment handover | Create the task with the full package for your IT agents. | Built in |

### 4. Fulfillment Verification · 5 skills
Match delivery to the reservation, update records, close.

| # | Skill | What it does | Tool |
|---|---|---|---|
| 1 | Resume and reconcile | Compare the delivered asset with the reserved one. | Freshservice ITAM · Reconcile delivery |
| 2 | Update asset attributes | Owner, location, state and lifecycle event. | Freshservice ITAM · Update asset attributes |
| 3 | Verify outcome | Check the record, approval and device state. | Intune · Read device |
| 4 | Confirm and close | Ask the employee to confirm, then close. | Built in |
| 5 | Hand over to a person | Hands over by itself, with the full conversation and what it tried, when it can’t finish. Sends misrouted work back to Employee Concierge. | Freshservice · Assign to group |

### 5. Human assist · 11 skills · add-on, off for agents
Freddy AI Copilot for your human agents. It is an add-on for Freshservice. Each capability is turned on in AI Agent Studio, under AI Copilot.

| # | Skill | What it does | Tool |
|---|---|---|---|
| 1 | Ticket summariser | Creates a concise summary of a ticket and its conversation, so an agent can pick it up quickly. | Freddy Copilot · Ticket summariser |
| 2 | Resolution notes generator | Drafts internal resolution notes for auditability and handoffs. | Freddy Copilot · Resolution notes generator |
| 3 | Reply suggester | Suggests replies drawn from your knowledge base articles, to speed up responses. | Freddy Copilot · Reply suggester |
| 4 | Multilingual reply suggester | Generates replies in several languages for global teams. | Freddy Copilot · Multilingual reply suggester |
| 5 | Writing assistant | Improves the tone, clarity and grammar of an agent’s message. | Freddy Copilot · Writing assistant |
| 6 | Similar ticket suggester | Surfaces earlier tickets with similar context, for faster resolution. | Freddy Copilot · Similar ticket suggester |
| 7 | Resolution insights | Reads similar resolved tickets, finds the likely root cause and outlines the steps other agents used to fix it. | Freddy Copilot · Resolution insights |
| 8 | Field autofill suggester | Recommends values for ticket fields, to cut manual updates. | Freddy Copilot · Field autofill suggester |
| 9 | Translator | Translates ticket content so agents can read it in their own language. | Freddy Copilot · Translator |
| 10 | Help article generator | Creates draft knowledge articles from ticket context. | Freddy Copilot · Help article generator |
| 11 | Knowledge content recommendations | Suggests relevant knowledge content while troubleshooting. | Freddy Copilot · Knowledge content recommendations |

Coming soon: Recover returned assets

## Knowledge Curator

### 1. Knowledge Creation · 10 skills
Drafts new articles from resolved tickets: bootstraps thin areas and finds recurring issues with no article. Every draft is for you to approve.

| # | Skill | What it does | Tool |
|---|---|---|---|
| 1 | Detect thin knowledge | Compares articles per category with ticket volume to find where knowledge is missing. | Freshservice · Read articles |
| 2 | Read resolved tickets | Reads closed or resolved tickets in your lookback period. Leaves out spam, duplicates and tickets with too little to go on. | Freshservice · Read tickets |
| 3 | Group tickets into topics | Groups tickets by meaning, not keywords. Only drafts topics above your minimum ticket count. | Built in |
| 4 | Draft categorised articles | Writes one consolidated article per topic. Every step links to the tickets it came from, and it never invents a step. | Built in |
| 5 | Create drafts in the knowledge base | Saves each article as a draft with a proposed category. AI Agents can’t use a draft until a person publishes it. | Freshservice · Create draft |
| 6 | Find recurring issues without an article | Looks for repeated resolutions that existing knowledge doesn’t cover. | Built in |
| 7 | Rank by frequency and impact | Orders the recommendations by ticket volume and expected effect. | Built in |
| 8 | Check for overlap first | If a close match exists, it recommends an edit instead of a new article. | Freshservice · Read articles |
| 9 | Draft a cited article | Needs two verified resolutions, or one strong outcome with the owner’s approval. | Built in |
| 10 | Send for review | Sends the draft through your knowledge approval workflow. Knowledge Curator never approves its own work. | Freshservice · Start approval |

### 2. Knowledge Validation · 4 skills
Checks existing knowledge for contradictions, duplicates and overlap, and recommends one action for each group.

| # | Skill | What it does | Tool |
|---|---|---|---|
| 1 | Find overlapping articles | Groups articles that contradict or duplicate each other into one finding, not pairs. | Freshservice · Read articles |
| 2 | Recommend one action | Merge, Split, Update or Retire. Retire means archive. Knowledge Curator never deletes. | Built in |
| 3 | Prepare the change drafts | Drafts the changes for each recommendation, ready for your review. | Freshservice · Create draft |
| 4 | Stop new duplicates | Checks every new or drafted article against existing ones before it is published. | Built in |

### 3. Knowledge Maintenance · 4 skills
Finds missing, incomplete or outdated content and proposes targeted edits, with a visible diff.

| # | Skill | What it does | Tool |
|---|---|---|---|
| 1 | Compare resolutions with articles | Checks real resolutions against what the article says today. | Freshservice · Read tickets |
| 2 | Find the sections that change | Keeps accurate content and only proposes the parts that need to change. | Built in |
| 3 | Draft a revised version with a visible diff | Never edits a published article in place. Each change is a new version you can revert. | Freshservice · Create draft |
| 4 | Add evidence to an open proposal | An article has at most one open proposal. New evidence goes into that one. | Built in |

### 4. Knowledge Readiness · 3 skills
Scores each article for how far AI Agents can rely on it, explains the score and says what to fix.

| # | Skill | What it does | Tool |
|---|---|---|---|
| 1 | Score each article | 0 to 100 across clarity, structure, accuracy and freshness, consistency and image accessibility. | Freshservice · Read articles |
| 2 | Explain every score | Each score comes with the issue found, why it hurts, and the fix. Never a bare number. | Built in |
| 3 | Recommend the fix | Links each fix to Edit and refresh or Find conflicts and duplicates, so you go from finding to fixing in one click. | Built in |

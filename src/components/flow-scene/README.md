# flow-scene: the "How it works" animations

One framework draws and plays every worker's "How it works" picture, plus the Studio Overview "How digital workers work together" picture.
Everything is React + TypeScript. Nothing is raw HTML. Animation is CSS transitions and keyframes driven by React state.

## Use it

```tsx
import { FlowScene, CrewFlow, FLOWS, crewFlow } from 'src/components/flow-scene';

<FlowScene flow={FLOWS.tr} scene="vpn" />        // one worker's flow; `scene` picks the example request (omit for the first)
<CrewFlow crew={crewFlow} scene="vpn" teamName="Service Desk" />  // the overview picture
```

Already wired in:
- Each worker Overview: `routes/discover/rollout/WorkerSetupOverview.tsx` -> `FlowHowItWorks.tsx` (chips + `FlowScene`).
- Studio Overview: `routes/discover/rollout/launch/LaunchMap.tsx` (tabs + `CrewFlow`).

## Files
| File | What it is |
|---|---|
| `flows/{concierge,ticketResolver,softwareHandler,hardwareHandler,knowledgeCurator,myConcierge}.ts` | One data object per worker: theme, shape, ring pattern, sources, steps, endings, example requests (scenes). Registered in `flows/index.ts` as `FLOWS`. |
| `flows/crew.ts` | Data for the overview picture (channels, crew, requests). |
| `flowTypes.ts`, `crewTypes.ts` | The data shapes. A new worker is one object of `FlowConfig`. |
| `FlowScene.tsx`, `CrewFlow.tsx` | The pictures. State in, markup out. |
| `flowScript.ts`, `crewScript.ts` | The story: an async script that moves state beat by beat. |
| `flowState.ts`, `crewState.ts` | The state shape, the first frame and the final frame (what reduced motion shows). |
| `beat.ts` | Every duration (`BEAT`, `CREW_BEAT`). Change pacing here only. |
| `geometry.ts` | Computed layout (any number of sources and endings). |
| `usePlayer.ts` | Runs one script at a time, cancels on replace or unmount, loops, autoplays when seen. |
| `digits-flow.css`, `crew-flow.css` | Styles. Dew tokens only; per-worker colours come in as `--fs-*` CSS variables from the data. |
| `flowIcons.tsx` | Icons by key. Hex colours are allowed only here and in `flows/*.ts`. |

## Rules
- Only `transform`, `opacity` and `stroke-dashoffset` animate. Reduced motion shows the final frame.
- No em-dashes in copy. "worker", "crew", "hand off", "the brief"; never "bot". "Freshworker" (not "Agent Concierge").
- Add a worker: add a `FlowConfig` file, register it in `flows/index.ts`. No other code changes.

## Tests
`flowScene.test.tsx` (data, story, markup, stylesheets), plus `rollout.test.tsx` and `launch.test.tsx` for the two places it is used.

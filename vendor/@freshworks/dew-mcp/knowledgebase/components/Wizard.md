# Wizard

## Component name

- **Documentation topic:** `Wizard`
- **Runtime:** **`Wizard`** and primitives (**`Wizard.Horizontal`**, **`Wizard.Vertical`**, **`Wizard.Indicator`**, **`Wizard.Marker`**, **`Wizard.Status`**, **`Wizard.Label`**) from **`@freshworks/dew-components`**. Types (**`IStepData`**, **`IWizardHorizontalProps`**, **`TWizard*`**, …) are specified under **TypeScript Types**.

## Description

**Wizard** exposes building blocks for **multi-step flows** and **compact progress**:

- **`Wizard.Horizontal`** — horizontal stepper (**`WizardStepper`**, **`orientation="horizontal"`**).
- **`Wizard.Vertical`** — vertical stepper; **height fills the container** (**give parent a defined height** so markers and body layout predictably).
- **`Wizard.Indicator`** — linear progress (**`<progress>`** for screen readers + segmented **`Wizard.Status`** bar).
- **Primitives:** **`Wizard.Marker`**, **`Wizard.Status`**, **`Wizard.Label`** for bespoke layouts.

Use **Horizontal / Vertical** when steps have labels/descriptions or marker-only timelines. Use **Indicator** for tight headers (“Step **n** of **k**”). Use primitives when mocks need custom wiring not covered by the stepper.

## Design & content guidelines

Summarized from **`DesignAndContentGuidelines.mdx`**.

### When to use

| Use for                                              | Avoid for                                                             |
| ---------------------------------------------------- | --------------------------------------------------------------------- |
| Multi-step forms, onboarding, checkout, guided setup | Single-step actions or simple confirmations                           |
| Showing completed, active, and upcoming steps        | Non-linear workflows or background task progress (use a progress bar) |

### Choosing a variant

| Variant                 | When to use                                                                    |
| ----------------------- | ------------------------------------------------------------------------------ |
| **`Wizard.Horizontal`** | Full-width layouts with **2–7** steps; top-of-page stepper                     |
| **`Wizard.Vertical`**   | Sidebar or narrow panels beside step content (**parent needs defined height**) |
| **`Wizard.Indicator`**  | Compact areas (modals, cards, mobile); segmented bar, **2–5** steps            |

### Size (`default` | `mini`)

| Size          | When to use                                          |
| ------------- | ---------------------------------------------------- |
| **`default`** | Standard flows with labels and optional descriptions |
| **`mini`**    | Minimal footprint—markers only, no labels            |

### Step states

Set **`status`** on step data or derive from **`currentStep`**: **`completed`**, **`active`**, **`upcoming`**, **`error`**. For **`error`**, pair **`errorMessage`** with **`InlineMessage`** (or similar) in the step body—not only on the marker.

### Clickable steps

Enable **`allowClickableSteps`** with **`onStepClick`** when users may revisit earlier steps. Allow completed steps; avoid jumping to upcoming steps when prerequisites are unfinished. Use per-step **`disabled`** where needed.

### Content

- **Labels:** one or two words per step (**Account**, **Review**, **Payment**)—not full sentences.
- **`description`:** at most one short sentence when extra context is needed.
- **Error copy:** state what failed and how to fix it (e.g. **Email address is required.**), not **Error** alone.
- **`aria-label`:** required on **`Wizard.Horizontal`** and **`Wizard.Vertical`**—name the flow (**Account setup steps**), not **Steps** or **Wizard**.

### Implementation notes

- **`currentStep`** and **`onStepClick`** indices are **1-based**.
- Horizontal labels truncate with **`Tooltip`** on overflow; vertical supports multi-line **`line-clamp`** + tooltip.
- Avoid **`@internal`** **`Wizard.Marker`** props (**`orientation`**, **`classNameDot`**) in consumer code.

## TypeScript Types

The tables cover **`IStepData`**, **`IStepperStepData`**, **`IWizardHorizontalProps`**, **`IWizardVerticalProps`**, **`IWizardIndicatorProps`**, **`IWizardMarkerProps`**, **`IWizardStatusProps`**, **`IWizardLabelProps`**, and **`TWizard*`** values callers pass on **`Wizard`** surfaces. **`IWizardStepperProps`** / **`IWizardBaseProps`** are internal stepper wiring—set props on **`Wizard.Horizontal`**, **`Wizard.Vertical`**, and **`Wizard.Indicator`** as documented below, not those internal types directly.

### Step data (`IStepperStepData`)

**Extends `IStepData`.**

| Field                      | Notes                                                                       |
| -------------------------- | --------------------------------------------------------------------------- |
| **`id`**                   | Required stable string (**key/id** semantics).                              |
| **`label`**                | Optional step title.                                                        |
| **`description`**          | Optional supporting copy.                                                   |
| **`status`**               | `'completed' \| 'active' \| 'upcoming' \| 'error'`.                         |
| **`disabled`**             | Optional per-step interaction lock (stepper merges with calculated states). |
| **`errorMessage`**         | Shown when **`status`** is **`error`**; drives tooltip/help text ids.       |
| **`icon`** / **`content`** | Optional custom marker/body payloads for advanced compositions.             |

**`IStepData`** subset is used wherever only metadata is needed (e.g. lean lists).

### `IWizardHorizontalProps` / `IWizardVerticalProps`

Extend **`IWizardBaseProps`**:

| Field                     | Required | Default     | Notes                                                                                                 |
| ------------------------- | -------- | ----------- | ----------------------------------------------------------------------------------------------------- |
| **`currentStep`**         | yes      | —           | **1-based** active index.                                                                             |
| **`aria-label`**          | yes      | —           | Stepper **`nav`** name.                                                                               |
| **`steps`**               | yes      | —           | **`readonly IStepperStepData[]`** (fixtures show label-only, with descriptions, or marker-only `id`). |
| **`size`**                | no       | `'default'` | **`'default' \| 'mini'`**.                                                                            |
| **`allowClickableSteps`** | no       | `false`     | Requires **`onStepClick`** for navigation.                                                            |
| **`onStepClick`**         | no       | —           | **`(stepIndex: number, step: IStepperStepData) => void`** (**1-based** index).                        |

### `IWizardIndicatorProps`

| Field                | Notes                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------ |
| **`currentStep`**    | **1-based** active step (**clamped** to **`totalSteps`**).                                 |
| **`totalSteps`**     | **2–5** after validation (**`TWizardIndicatorTotalSteps`**).                               |
| **`stepTitle`**      | Optional subtitle line under caption.                                                      |
| **`stepLabel`**      | Overrides caption text (default **`Step X of Y`**).                                        |
| **`layout`**         | **`'shrunk' \| 'even'`** (default **`shrunk`**) — inactive segment width behavior.         |
| **`completedSteps`** | Optional **`readonly number[]`** of **1-based** completed indexes for non-linear progress. |
| **`width`**          | Number (**px**) or CSS string (**default ~180px** styling).                                |
| **`aria-label`**     | Required accessible name on hidden **`<progress>`**.                                       |

Semantics: screen readers get **`aria-valuetext`** like **`Step 2 of 5: Profile`** when **`stepTitle`** is set.

### `IWizardMarkerProps` (discriminated)

- **Static:** `isClickable` false/omitted — optional **`aria-label`**.
- **Clickable:** **`isClickable: true`** + **`onClick`** + required **`aria-label`**, optional **`disabled`**.

Consumers rarely need primitives unless building custom visuals.

### `IWizardStatusProps`

**`state`:** **`'completed' | 'active' | 'inactive'`**; **`width`:** **`number`** or **`'flex'`**.

### `IWizardLabelProps`

Typography helpers: **`variant`**, **`tone`**, **`weight`**, **`isTruncated`**.

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```typescript
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

```typescript
import { Wizard, TextButton, InlineMessage } from '@freshworks/dew-components';
```

## Examples

### Horizontal — names only

```tsx
import { Wizard } from '@freshworks/dew-components';

const steps = [
	{ id: '1', label: 'Account' },
	{ id: '2', label: 'Profile' },
	{ id: '3', label: 'Review' },
];

export function HorizontalNames() {
	return <Wizard.Horizontal steps={steps} currentStep={2} aria-label='Onboarding steps' />;
}
```

### Horizontal — clickable + footer controls

Clickable steps plus Back/Next controlled by parent state.

```tsx
import { useState } from 'react';
import { Wizard, TextButton } from '@freshworks/dew-components';

const steps = [
	{ id: '1', label: 'Account' },
	{ id: '2', label: 'Profile' },
	{ id: '3', label: 'Review' },
];

export function HorizontalInteractive() {
	const [current, setCurrent] = useState(1);
	return (
		<div className='fw-flex fw-flex-col fw-gap-200'>
			<Wizard.Horizontal
				steps={steps}
				currentStep={current}
				allowClickableSteps
				onStepClick={(n) => setCurrent(n)}
				aria-label='Interactive wizard'
			/>
			<div className='fw-flex fw-items-center fw-justify-between fw-p-200 fw-rounded-small fw-border fw-border-default'>
				<span className='fw-text-sm fw-text-secondary'>
					Step {current}: <strong>{steps[current - 1].label}</strong>
				</span>
				<div className='fw-flex fw-gap-100'>
					<TextButton
						variant='secondary'
						disabled={current <= 1}
						onClick={() => setCurrent((s) => s - 1)}
					>
						Back
					</TextButton>
					<TextButton
						variant='primary'
						disabled={current >= steps.length}
						onClick={() => setCurrent((s) => s + 1)}
					>
						Next
					</TextButton>
				</div>
			</div>
		</div>
	);
}
```

### Vertical — container height

Vertical steppers **stretch to parent height**.

```tsx
import { Wizard } from '@freshworks/dew-components';

const steps = [
	{ id: '1', label: 'Account', description: 'Create your credentials' },
	{ id: '2', label: 'Profile', description: 'Enter your details' },
	{ id: '3', label: 'Review', description: 'Confirm and submit' },
];

export function VerticalPanel() {
	return (
		<div className='fw-flex fw-h-[400px] fw-gap-200'>
			<div className='fw-w-1/5 fw-min-h-0'>
				<Wizard.Vertical steps={steps} currentStep={2} aria-label='Profile setup steps' />
			</div>
			<div className='fw-flex-1 fw-flex fw-items-center fw-justify-center fw-border fw-rounded-md'>
				Panel content
			</div>
		</div>
	);
}
```

### Marker-only rails

```tsx
import { Wizard } from '@freshworks/dew-components';

const markerOnly = [{ id: '1' }, { id: '2' }, { id: '3' }, { id: '4' }];

export function MarkersOnly() {
	return <Wizard.Horizontal steps={markerOnly} currentStep={3} aria-label='Progress markers' />;
}
```

### Indicator with navigation

**`Wizard.Indicator`** with Back/Next controls.

```tsx
import { useState } from 'react';
import { Wizard, TextButton } from '@freshworks/dew-components';

export function IndicatorDemo() {
	const [step, setStep] = useState(2);

	return (
		<div className='fw-flex fw-flex-col fw-gap-200 fw-max-w-[400px]'>
			<Wizard.Indicator
				currentStep={step}
				totalSteps={5}
				stepTitle='Profile'
				layout='shrunk'
				aria-label='Setup progress'
			/>
			<div className='fw-flex fw-gap-100'>
				<TextButton
					variant='secondary'
					disabled={step <= 1}
					onClick={() => setStep((s) => Math.max(1, s - 1))}
				>
					Back
				</TextButton>
				<TextButton
					variant='primary'
					disabled={step >= 5}
					onClick={() => setStep((s) => Math.min(5, s + 1))}
				>
					Next
				</TextButton>
			</div>
		</div>
	);
}
```

### Error recovery sketch

Use dynamic **`steps`** where **`status`** / **`errorMessage`** reflects validation; gate **Next** until resolved. Use **`size="mini"`** when the stepper sits in a dense header or small modal.

```tsx
import { useState } from 'react';
import { Wizard, TextButton, InlineMessage } from '@freshworks/dew-components';

export function WizardWithErrorGate() {
	const [step, setStep] = useState(2);
	const [blocked, setBlocked] = useState(true);

	const steps = [
		{ id: 'a', label: 'Details' },
		{
			id: 'b',
			label: 'Verify',
			status: blocked ? ('error' as const) : undefined,
			errorMessage: blocked ? 'Fix validation before continuing.' : undefined,
		},
		{ id: 'c', label: 'Done' },
	];

	const showBanner = step === 2 && blocked;

	return (
		<div className='fw-flex fw-flex-col fw-gap-200'>
			<Wizard.Horizontal
				steps={steps}
				currentStep={step}
				allowClickableSteps
				onStepClick={setStep}
				aria-label='Validation wizard'
			/>
			{showBanner ? (
				<div className='fw-flex fw-flex-col fw-gap-200 fw-p-200 fw-border fw-rounded-md'>
					<InlineMessage variant='error'>Please fix validation errors.</InlineMessage>
					<div className='fw-flex fw-gap-100'>
						<TextButton variant='secondary' onClick={() => setStep(1)}>
							Back
						</TextButton>
						<TextButton variant='primary' onClick={() => setBlocked(false)}>
							Resolve
						</TextButton>
					</div>
				</div>
			) : null}
		</div>
	);
}
```

## Usecases

### 1. Modal or page onboarding

Combine **`Wizard.Horizontal`** with local state machines; **`size="mini"`** for constrained modals.

### 2. Sidebar + content split

Use **`Wizard.Vertical`** inside a fractional-width column or sidebar layout.

### 3. Lightweight progress snippet

Embed **`Wizard.Indicator`** in headers or **`InlineMessage`** regions; set **`layout="even"`** when segment widths must match.

### Additional ideas

- **Non-linear completion:** **`completedSteps`** on **`Wizard.Indicator`**.
- **Marker-only progress:** use **`Wizard.Marker`** / **`Wizard.Indicator`** patterns that emphasize step ticks without long labels when space is tight.
- **Custom icons per step:** **`IStepperStepData.icon`**.

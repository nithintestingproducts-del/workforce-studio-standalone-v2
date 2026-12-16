# RadioGroup

## Component name

- **Documentation topic:** `RadioGroup`
- **Runtime import:** **`RadioGroup`** from **`@freshworks/dew-components`**. Full props and option-field shapes are documented under **TypeScript Types** below.

## Description

**RadioGroup** manages mutually exclusive choices: shared **`name`**, optional group **`label`** (**`fieldset`** + **`legend`**), **`orientation`**, validation (**`hasError`**), and disabled state. Pass **`options: IRadioOption[]`** for typical labeled rows, or compose **`Radio`** children when you need row markup beyond what **`options`** expresses.

Use **RadioGroup** for single-select settings, forms, and filters. Use **Checkbox** / **CheckboxGroup** for multi-select; use **Toggle** for binary on/off.

## Design & content guidelines

Distilled from **`Radio/DesignAndContentGuidelines.mdx`**.

- **When to use:** Single selection among related alternatives (payment method, shipping speed, theme). Not for multi-select or command actions.
- **Orientation:** Default **`vertical`** for longer labels or **`helpText`**; **`horizontal`** only for short, scannable options—watch narrow viewports for awkward wraps.
- **Legend:** With **`label`**, the group renders as **`fieldset`** + **`legend`** for semantics and screen readers; without **`label`**, context must come from surrounding copy.
- **Options vs children:** Prefer **`options`** for typical labeled rows; the **children** pattern composes raw **`Radio`** nodes—use when you need custom row markup the **`options`** array does not cover.
- **States:** **`disabled`** / **`hasError`** can apply at group level; individual **`IRadioOption`** entries can set **`disabled`** or **`hasError`** for partial states.
- **Content:** Group labels name the decision (“Payment method”); option labels stay short and distinct without repeating the legend text.

## TypeScript Types

The group is configured with **`IRadioGroupProps`**; each entry in **`options`** follows **`IRadioOption`**. Tables below list props, literals, and defaults—use them as the contract when implementing or generating code.

### `IRadioOption`

| Field                          | Required | Notes                                |
| ------------------------------ | -------- | ------------------------------------ |
| **`value`**                    | yes      | Passed to the input                  |
| **`label`**                    | yes      | **`ReactNode`** (string or rich JSX) |
| **`id`**                       | no       | DOM id for input                     |
| **`disabled`**, **`hasError`** | no       | Per-row overrides                    |
| **`helpText`**                 | no       | **`ReactNode`** supporting copy      |

### `Orientation`

**`'horizontal' | 'vertical'`** — same literals as the **`orientation`** prop on **`RadioGroup`**.

### `IRadioGroupProps`

| Prop                                                                                                                                                                                                                 | Default      | Notes                                                          |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | -------------------------------------------------------------- |
| **`name`**                                                                                                                                                                                                           | —            | Required; shared input name                                    |
| **`value`**                                                                                                                                                                                                          | —            | Controlled selected value                                      |
| **`defaultValue`**                                                                                                                                                                                                   | —            | Uncontrolled initial                                           |
| **`disabled`**, **`hasError`**                                                                                                                                                                                       | `false`      | Group-level                                                    |
| **`label`**, **`legendClassName`**                                                                                                                                                                                   | —            | Fieldset legend                                                |
| **`orientation`**                                                                                                                                                                                                    | `'vertical'` |                                                                |
| **`onChange`**                                                                                                                                                                                                       | —            | **`(event, value: string) => void`**                           |
| **`options`**                                                                                                                                                                                                        | —            | **`IRadioOption[]`**; when set, drives rows                    |
| **`children`**                                                                                                                                                                                                       | —            | Alternative composition (compose with **`Radio`** as children) |
| **`className`**, **`optionClass`**, **`bindLabel`** (`'label'` default), **`optionWrapperClass`**, **`labelClassName`**, **`contentWrapperClass`**, **`radioGroupOptionsWrapperClassName`**, **`selectedClassName`** | —            | Styling hooks                                                  |

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```typescript
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

```typescript
import { RadioGroup } from '@freshworks/dew-components';
```

## Examples

### Options-driven group with help text, errors, and horizontal layout

```tsx
import { useState } from 'react';
import { RadioGroup } from '@freshworks/dew-components';

const paymentOptions = [
	{ id: 'card', value: 'card', label: 'Credit card' },
	{
		id: 'bank',
		value: 'bank',
		label: 'Bank transfer',
		hasError: true,
		helpText: 'Bank verification failed',
	},
	{ id: 'paypal', value: 'paypal', label: 'PayPal' },
];

export function RadioGroupForms() {
	const [method, setMethod] = useState('card');

	return (
		<div className='fw-flex fw-flex-col fw-gap-400'>
			<RadioGroup
				name='payment'
				label='Payment method'
				options={paymentOptions}
				value={method}
				onChange={(_e, v) => setMethod(v)}
			/>
			<RadioGroup
				name='shipping'
				label='Shipping speed'
				orientation='horizontal'
				options={[
					{ id: 'std', value: 'standard', label: 'Standard' },
					{
						id: 'exp',
						value: 'express',
						label: 'Express',
						disabled: true,
						helpText: 'Unavailable in your region',
					},
					{ id: 'night', value: 'overnight', label: 'Overnight' },
				]}
				value='standard'
				onChange={() => {}}
			/>
			<RadioGroup
				name='required'
				label='Required field'
				hasError
				options={[
					{ id: 'a', value: 'a', label: 'Option A' },
					{ id: 'b', value: 'b', label: 'Option B' },
				]}
				value='a'
				onChange={() => {}}
			/>
		</div>
	);
}
```

### Rich labels, styling hooks, uncontrolled mode

```tsx
import { RadioGroup } from '@freshworks/dew-components';

export function RadioGroupMarketing() {
	return (
		<div className='fw-flex fw-flex-col fw-gap-400'>
			<RadioGroup
				name='plan-rich'
				label='Select a plan'
				defaultValue='pro'
				options={[
					{
						id: 'basic',
						value: 'basic',
						label: (
							<span className='fw-flex fw-items-center fw-gap-100'>
								<span>Basic</span>
								<span className='fw-text-xs fw-bg-container fw-px-100 fw-py-25 fw-rounded-small'>
									Free
								</span>
							</span>
						),
						helpText: 'Perfect for getting started',
					},
					{
						id: 'pro',
						value: 'pro',
						label: (
							<span className='fw-flex fw-items-center fw-gap-100'>
								<span className='fw-font-semibold'>Pro</span>
								<span className='fw-text-xs fw-bg-brand fw-text-white fw-px-100 fw-py-25 fw-rounded-small'>
									Popular
								</span>
							</span>
						),
						helpText: '$19/month — see features in product marketing.',
					},
				]}
				onChange={(_e, v) => console.log(v)}
				selectedClassName='fw-border-brand fw-bg-info-mildest'
				labelClassName='fw-font-semibold'
				contentWrapperClass='fw-bg-container fw-p-100 fw-rounded-medium'
			/>
			<RadioGroup
				name='plan-uncontrolled'
				label='Uncontrolled example'
				defaultValue='option-2'
				options={[
					{ id: 'o1', value: 'option-1', label: 'Option 1' },
					{ id: 'o2', value: 'option-2', label: 'Option 2 (default)' },
					{ id: 'o3', value: 'option-3', label: 'Option 3' },
				]}
				onChange={(_e, v) => console.log(v)}
			/>
		</div>
	);
}
```

## Usecases

### Shipping methods with some lanes unavailable

Use per-option **`disabled`** and **`helpText`** to explain regional limits while keeping the rest of the group interactive.

### Pricing tiers with badges in labels

`label` as **`ReactNode`** supports badges and emphasis without leaving **`RadioGroup`** (rich labels in **`options`**).

**Additional cases (no full examples):** indicator-only horizontal rows (narrow **`orientation`** / layout patterns may require internal **`Radio`** usage); **`radioGroupOptionsWrapperClassName`** for tightening gap; group-level **`disabled`** with helptext rows.

# Checkbox

## Component name

- **Documentation topic:** `Checkbox`
- **Runtime imports:** **`Checkbox`**, **`CheckboxGroup`** from **`@freshworks/dew-components`**. **`ICheckboxProps`** and **`ICheckboxGroupProps`** are defined under **TypeScript Types**.

---

## Description

Dew **Checkbox** is a native `<input type="checkbox">` wrapped in a styled 24×24px hit target with unchecked, checked, and **indeterminate** (“mixed”) visuals. It supports **indicator-only**, **`label`**, **`label` + `description`**, or rich **`children`** as the clickable label area.

Use **CheckboxGroup** when two or more related options share **one array of selected values**, one optional **`name`** for form posts, and/or **group-level** `isDisabled`, `isInvalid`, or `isRequired`. Use a **standalone Checkbox** (or unrelated checkboxes without a group) for single consents, unrelated toggles, or table row selection. For **select all / partial selection**, combine a **parent** checkbox (`isIndeterminate`, controlled `checked`) whose **`onChange`** clears or fills the child values while **child** checkboxes use **`value`** strings so the group maintains the selection array.

---

## Design & content guidelines

Distilled from `CheckboxDesignAndContentGuidelines.mdx` and `CheckboxGroupDesignAndContentGuidelines.mdx`, plus `Docs/spec.md` / `Docs/vqa.md` where they add product context.

### Checkbox — when to use

| Use Checkbox for                                                    | Avoid Checkbox for                                  |
| ------------------------------------------------------------------- | --------------------------------------------------- |
| Multiple independent options (notification channels, feature flags) | Single choice from a list → **Radio** or **Select** |
| Agreements (terms, opt-ins)                                         | Immediate on/off settings → **Toggle**              |
| Select-all / partial hierarchy (`isIndeterminate`)                  | Primary actions → **Button**                        |
| Any valid combination of selections                                 | Binary “live” settings better modeled as a toggle   |

### Checkbox — selection states

| State                                 | Meaning                                                                                                         |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| **Unchecked**                         | Option off                                                                                                      |
| **Checked**                           | Option on                                                                                                       |
| **Indeterminate** (`isIndeterminate`) | Partial selection (e.g. parent when some children checked). Set programmatically; visually overrides `checked`. |

### Checkbox — label and layout

- Prefer a visible **label** (`label` prop or `children`).
- **Description** clarifies when needed; do **not** repeat the label.
- Indicator is **24×24px** with **8px** gap (`fw-gap-100`) to text; vertical spacing between stacked checkboxes is typically **16px** (`fw-gap-200` in group).
- **Bare** checkboxes need **`aria-label`** (or `aria-labelledby`) — never `aria-label="Checkbox"`.

### Checkbox — disabled and error

- **Disabled:** keep visible; explain with **Tooltip** / **InlineMessage** if the reason is not obvious.
- **Error:** set `isInvalid` and wire **`aria-describedby`** to visible error copy (`role="alert"` recommended). **`isDisabled` wins** over invalid styling and `aria-invalid`.

### Checkbox — content (labels)

Labels describe the **option or outcome**, sentence case, concise — e.g. “Email notifications”, not “Turn on email notifications”.

### CheckboxGroup — when to use

| Use CheckboxGroup for                              | Avoid for                            |
| -------------------------------------------------- | ------------------------------------ |
| Same category / shared validation (“at least one”) | Single checkbox                      |
| Select-all hierarchies                             | Unrelated scattered options          |
| Settings panels with grouped prefs                 | Single-choice flows → **RadioGroup** |

### CheckboxGroup — select all

- Parent: unchecked = none selected; **indeterminate** = some; checked = all.
- Parent controls children via **`onChange`** updating the same `value` array children use; parent is typically **controlled** (`checked` / `isIndeterminate`) and often **omit `value`** on the parent so it is not merged into the group’s array (see Examples).
- Indent children (e.g. `fw-ps-400`) to show hierarchy.

### CheckboxGroup — content

- **Group label:** names the **category** (“Notification preferences”), not “Checkboxes”.
- **Group errors:** specific and actionable (“Please select at least one notification method”), referencing the group, not vague “Error”.
- **Accessible name:** `aria-labelledby` to a visible heading, or **`aria-label`** describing the group — not “Checkbox group”.

### Accessibility (implementation-aligned)

- Each checkbox exposes **`aria-checked`**: `"true"` | `"false"` | `"mixed"` when indeterminate.
- Focus ring uses **`focus-visible`** semantics (brand ring via peer styling).
- **`CheckboxGroup`** root is **`role="group"`** — provide **`aria-label`** or **`aria-labelledby`**.
- Invalid state is applied to **each checkbox input** (`aria-invalid`); the **group container does not use `aria-invalid`** (invalid group still sets invalid on children).
- Link errors and hints with **`aria-describedby`** on the **group** for group messages; on each **checkbox** for per-field errors.

### Known VQA / spec notes

- Default **unchecked** border contrast is flagged in `Docs/vqa.md` as a **design token** concern (not a component bug).
- RTL: prefer **logical** spacing utilities (`ps` / `pe`) for indentation in groups.

---

## TypeScript Types

`ICheckboxProps` extends **`Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'type' | 'checked' | 'defaultChecked' | 'disabled' | 'required'>`** and adds Dew-specific fields. Standard HTML/ARIA attributes (`id`, `name`, `aria-*`, `className`, etc.) pass through to the native input (with `className` applied to the appropriate root: bare = indicator wrapper; with label/children = outer `<label>`).

```tsx
import type { ComponentProps } from 'react';
import { Checkbox, CheckboxGroup } from '@freshworks/dew-components';

type CheckboxProps = ComponentProps<typeof Checkbox>;
```

### `ICheckboxProps` (consumer contract)

| Prop                  | Type                                                               | Default | Purpose                                                                                                            |
| --------------------- | ------------------------------------------------------------------ | ------- | ------------------------------------------------------------------------------------------------------------------ |
| **`checked`**         | `boolean`                                                          | —       | Controlled checked state. If provided, component is controlled.                                                    |
| **`defaultChecked`**  | `boolean`                                                          | `false` | Initial checked state when uncontrolled. Ignored when `checked` is used for control.                               |
| **`onChange`**        | `(checked: boolean, event: ChangeEvent<HTMLInputElement>) => void` | —       | Fires after interaction; first arg is the new checked boolean.                                                     |
| **`isIndeterminate`** | `boolean`                                                          | `false` | Mixed state; sets DOM `indeterminate` and `aria-checked="mixed"`. **Visual precedence over `checked`.**            |
| **`isDisabled`**      | `boolean`                                                          | `false` | Disables input; merges with group. **Precedence over `isInvalid`.**                                                |
| **`isInvalid`**       | `boolean`                                                          | `false` | Error styling + `aria-invalid` when not disabled. Pair with **`aria-describedby`**.                                |
| **`isRequired`**      | `boolean`                                                          | `false` | Native `required` + `aria-required`; merges with group.                                                            |
| **`value`**           | `string`                                                           | —       | Form value when checked; **required for group membership** — group stores selected **value strings** in its array. |
| **`label`**           | `string`                                                           | —       | Text label; ignored if **`children`** set.                                                                         |
| **`description`**     | `string`                                                           | —       | Subtext under label; **only rendered if `label` is also provided**; ignored if `children` set.                     |
| **`children`**        | `ReactNode`                                                        | —       | Custom label content; **overrides** `label` and `description`.                                                     |
| **`data-testid`**     | `string`                                                           | —       | On **bare** checkbox, targets the **input**; with label/description/children, targets the wrapping **`<label>`**.  |

**Precedence:** `isIndeterminate` overrides checked visuals; `isDisabled` suppresses invalid styling and `aria-invalid`.

### `ICheckboxGroupProps`

| Prop                   | Type                         | Default      | Purpose                                                                          |
| ---------------------- | ---------------------------- | ------------ | -------------------------------------------------------------------------------- |
| **`value`**            | `string[]`                   | —            | Controlled selected values. Present → controlled mode.                           |
| **`defaultValue`**     | `string[]`                   | `[]`         | Initial selection when uncontrolled.                                             |
| **`onChange`**         | `(values: string[]) => void` | —            | Full array after each toggle.                                                    |
| **`name`**             | `string`                     | —            | Sets `name` on child inputs unless a child passes its own **`name`**.            |
| **`isDisabled`**       | `boolean`                    | `false`      | Disables all children (merged with per-checkbox `isDisabled`).                   |
| **`isInvalid`**        | `boolean`                    | `false`      | Invalid styling on children; pair group **`aria-describedby`** with error text.  |
| **`isRequired`**       | `boolean`                    | `false`      | Required semantics on children.                                                  |
| **`aria-label`**       | `string`                     | —            | Accessible name when no visible group label.                                     |
| **`aria-labelledby`**  | `string`                     | —            | Points to visible group title.                                                   |
| **`aria-describedby`** | `string`                     | —            | Group helper or error ids.                                                       |
| **`children`**         | `ReactNode`                  | **required** | Usually **`Checkbox`** nodes (`value` on each selectable option).                |
| **`className`**        | `string`                     | —            | On the **`role="group"`** container (`fw-flex fw-flex-col fw-gap-200` baseline). |
| **`data-testid`**      | `string`                     | —            | On the group container.                                                          |

**Group behavior:** toggling reads/writes **`value`** string on each child `Checkbox`. Without a **`value`** on a child inside a group, that checkbox does **not** participate in the group’s selection array (useful for select-all rows driven only by `checked`/`onChange`).

**Ref:** `Checkbox` forwards ref to the **`HTMLInputElement`**. `CheckboxGroup` does not forward ref.

---

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```typescript
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

```typescript
import { Checkbox, CheckboxGroup } from '@freshworks/dew-components';
```

---

## Examples

### Bare checkbox — states and `aria-label`

Indicator-only patterns (e.g. tables) **must** supply an accessible name.

```tsx
import { Checkbox } from '@freshworks/dew-components';

export function CheckboxStatesDemo() {
	return (
		<div className='fw-flex fw-gap-400 fw-items-center'>
			<Checkbox aria-label='Unchecked' defaultChecked={false} />
			<Checkbox aria-label='Checked' defaultChecked />
			<Checkbox aria-label='Indeterminate partial selection' isIndeterminate />
			<Checkbox aria-label='Disabled' defaultChecked isDisabled />
			<Checkbox
				aria-label='Invalid'
				defaultChecked={false}
				isInvalid
				aria-describedby='checkbox-error'
			/>
		</div>
	);
}
```

### Label, label + description, and custom `children`

`description` is ignored without `label`. `children` replace both.

```tsx
import { Checkbox } from '@freshworks/dew-components';

export function CheckboxLabelVariants() {
	return (
		<div className='fw-flex fw-flex-col fw-gap-300'>
			<Checkbox label='Remember me' defaultChecked />
			<Checkbox
				label='Email notifications'
				description='Receive updates about your account activity'
			/>
			<Checkbox defaultChecked={false} className='fw-items-center'>
				<span className='fw-py-25'>
					I agree to the{' '}
					<a href='#terms' className='fw-text-brand fw-underline'>
						terms and conditions
					</a>
				</span>
			</Checkbox>
		</div>
	);
}
```

### Controlled checkbox and indeterminate interaction

```tsx
import { useState } from 'react';
import { Checkbox } from '@freshworks/dew-components';

export function ControlledIndeterminate() {
	const [checked, setChecked] = useState(false);
	const [mixed, setMixed] = useState(true);

	return (
		<Checkbox
			aria-label='Mixed then checked'
			checked={mixed ? false : checked}
			isIndeterminate={mixed}
			onChange={(next) => {
				setMixed(false);
				setChecked(next);
			}}
		/>
	);
}
```

### CheckboxGroup — uncontrolled default, descriptions, disabled, invalid

```tsx
import { Checkbox, CheckboxGroup } from '@freshworks/dew-components';

export function NotificationGroup() {
	return (
		<div className='fw-flex fw-flex-col fw-gap-400'>
			<CheckboxGroup aria-label='Notification preferences' defaultValue={['email']}>
				<Checkbox
					value='email'
					label='Email notifications'
					description='Receive updates via email'
				/>
				<Checkbox
					value='sms'
					label='SMS notifications'
					description='Receive updates via text message'
				/>
				<Checkbox
					value='push'
					label='Push notifications'
					description='Receive updates in your browser'
				/>
			</CheckboxGroup>

			<CheckboxGroup aria-label='Disabled group' defaultValue={['a']} isDisabled>
				<Checkbox value='a' label='Selected option' />
				<Checkbox value='b' label='Unselected option' />
			</CheckboxGroup>

			<CheckboxGroup
				aria-label='Error group'
				defaultValue={[]}
				isInvalid
				aria-describedby='group-err'
			>
				<Checkbox value='option1' label='Option 1' />
				<Checkbox value='option2' label='Option 2' />
			</CheckboxGroup>
			<span id='group-err' role='alert' className='fw-text-sm fw-text-error'>
				Please select at least one option
			</span>
		</div>
	);
}
```

### Native form **`name`** and submission

Shared `name` yields multiple entries in `FormData` for checked values.

```tsx
import { Checkbox, CheckboxGroup } from '@freshworks/dew-components';

export function PreferencesForm() {
	return (
		<form
			onSubmit={(e) => {
				e.preventDefault();
				const data = new FormData(e.currentTarget);
				console.log(data.getAll('preferences'));
			}}
		>
			<CheckboxGroup name='preferences' defaultValue={['email']} aria-label='Contact channels'>
				<Checkbox value='email' label='Email' />
				<Checkbox value='sms' label='SMS' />
				<Checkbox value='push' label='Push' />
			</CheckboxGroup>
			<button type='submit'>Save</button>
		</form>
	);
}
```

### Select all — controlled array + parent without group `value`

**Select-all pattern:** the parent row uses **`checked`** / **`isIndeterminate`** and **`onChange`** to update the selected array; each option row uses **`value`**.

```tsx
import type { ChangeEvent } from 'react';
import { useState } from 'react';
import { Checkbox, CheckboxGroup } from '@freshworks/dew-components';

const OPTIONS = ['option1', 'option2', 'option3'] as const;

export function SelectAllExample() {
	const [selected, setSelected] = useState<string[]>(['option1']);

	const allSelected = selected.length === OPTIONS.length;
	const someSelected = selected.length > 0 && selected.length < OPTIONS.length;

	const handleSelectAll = (checked: boolean, _event: ChangeEvent<HTMLInputElement>) => {
		setSelected(checked ? [...OPTIONS] : []);
	};

	return (
		<CheckboxGroup value={selected} onChange={setSelected} aria-label='Selectable options'>
			<Checkbox
				label='Select all'
				checked={allSelected}
				isIndeterminate={someSelected}
				onChange={handleSelectAll}
			/>
			<div className='fw-ps-400 fw-flex fw-flex-col fw-gap-200'>
				<Checkbox value='option1' label='Option 1' />
				<Checkbox value='option2' label='Option 2' />
				<Checkbox value='option3' label='Option 3' />
			</div>
		</CheckboxGroup>
	);
}
```

### Group with icon-only row checkboxes — external visible row text

Reserve **`aria-label`** on each **`Checkbox`** for the row selector; optionally add **`aria-labelledby`** on the group for the section heading.

```tsx
import { Checkbox, CheckboxGroup } from '@freshworks/dew-components';

export function RowSelectionGroup() {
	return (
		<CheckboxGroup aria-label='Selectable table rows'>
			<div className='fw-flex fw-items-center fw-gap-200'>
				<Checkbox value='row1' aria-label='Select row 1' />
				<span>Row 1 content</span>
			</div>
			<div className='fw-flex fw-items-center fw-gap-200'>
				<Checkbox value='row2' aria-label='Select row 2' />
				<span>Row 2 content</span>
			</div>
		</CheckboxGroup>
	);
}
```

### Long copy and composite error pairing

Wrap in a max-width container if needed; always wire **`aria-describedby`** when `isInvalid`.

```tsx
import { Checkbox } from '@freshworks/dew-components';

export function LongLabelWithError() {
	return (
		<div className='fw-flex fw-flex-col fw-gap-100' style={{ maxWidth: 400 }}>
			<Checkbox
				label='I agree to the terms, privacy policy, and data processing disclosures'
				defaultChecked={false}
				isInvalid
				aria-describedby='terms-error'
			/>
			<span id='terms-error' role='alert' className='fw-text-sm fw-text-error'>
				You must accept the terms to continue
			</span>
		</div>
	);
}
```

## Usecases

### 1. Form multi-select with validation

Use **`CheckboxGroup`** with **`isRequired`** or custom validation toggling **`isInvalid`**, and **`aria-describedby`** on the group pointing to **`role="alert"`** copy. Prefer **`aria-labelledby`** tied to the field-set heading so the group is announced with a human-readable category (“Notification preferences”). Use **`value`** strings that match your API (e.g. `email`, `sms`).

### 2. Table bulk selection with select-all header

Implement **`SelectAllExample`** pattern: derive **`allSelected`** / **`someSelected`** from child values; drive parent with **`checked`** + **`isIndeterminate`** + **`onChange`** that replaces the selection array without giving the parent a **`value`** that collides with real row ids.

### 3. Terms and legal acknowledgement

Single **`Checkbox`** with **`children`** containing the legal link avoids splitting interactive links across implicit label behavior issues; ensure focus order remains logical. Combine **`isRequired`** with form-level validation and **`aria-describedby`** on error.

**Additional scenarios (abbreviated):** controlled vs uncontrolled parity when toggling values; overriding **`name`** on one child for special POST shapes; stacking groups with **`fw-gap-500`**; pairing **`isDisabled`** on the group when the whole section is unavailable; using **`ref`** to focus the first invalid checkbox after submit.

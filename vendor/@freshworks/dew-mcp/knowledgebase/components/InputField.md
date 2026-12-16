# InputField

## Component name

**InputField** (documentation topic: `InputField`)

- **Public API:** the **compound** object **`InputField`** (root) with **`InputField.Label`**, **`InputField.Field`**, **`InputField.Input`**, **`InputField.Prefix`**, **`InputField.Suffix`**, **`InputField.UnitSelect`**, **`InputField.HelpText`**, **`InputField.ErrorMessage`**. Import from **`@freshworks/dew-components`**.

**Types:** **`IInputFieldRootProps`**, **`IInputFieldLabelProps`**, **`IInputFieldInputProps`**, **`IInputFieldUnitSelectProps`**, **`IFormMessageProps`** (help/error slots)—the tables below are the full contract for the compound API.

## Description

**InputField** composes label, bordered field chrome, native **`<input>`**, optional prefix/suffix slots, optional **unit** picker, help text, and error messaging with shared **React context** so **ids**, **`aria-invalid`**, **`aria-describedby`**, **`aria-required`**, and **disabled/error** visuals stay aligned.

Use it when you need **full control** over layout (icons in the label row vs inside the field, static suffix text, numeric + unit dropdown, inline-style borderless input inside a field shell). For a **flat labeled single-line API** prefer **`TextField`**; for **password + show/hide** use **`PasswordInputField`**; for **multi-line** copy use **`TextAreaField`** (see **Related**).

---

## Design & content guidelines

_No `DesignAndContentGuidelines.mdx` in `InputFields/InputField/`._ The points below distill **`docs/spec.md`** and current **`InputField`** implementation behavior.

### When to use compound InputField vs convenience wrappers

| Prefer **InputField**                                                                       | Prefer **`TextField` / `PasswordInputField` / `TextAreaField`**     |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Prefix/suffix inside the field, label icons (`iconPrefix` / `iconSuffix`), **`UnitSelect`** | Standard labeled single line, password with toggle only, paragraphs |
| Inline edit-style **`noBorder`** on the input with border on **`Field`**                    | You do not need slot composition                                    |

### Anatomy and layout (spec-aligned)

- **Label above field**; optional **`InputField.HelpText`** and **`InputField.ErrorMessage`** below (error uses alert semantics via shared primitives).
- **Prefix / suffix**: leading or trailing addon inside **`InputField.Field`**; single focus ring on the **field** wrapper.
- **Sizing (spec):** 32px input height; ~8px horizontal padding inside input; label → field gap ~4px; field → helper ~4px; label-row icons **12×12**, in-field addon icons commonly **16×16** with spacing per spec token notes.

### States

- **Default, hover, focus, disabled, error, filled**: error border + **`aria-invalid`** come from **`InputField`** root **`hasError`**; do **not** try to drive error state separately on **`InputField.Input`** (root owns it via context).
- **Required:** Set **`required`** on **root** for native **`required`** + **`aria-required`** on the input; set **`InputField.Label required`** for visible asterisk—keep them consistent.

### Accessibility

- **Label**: **`InputField.Label`** wires **`htmlFor`** to the context **id**.
- **Described-by**: **`HelpText`** and **`ErrorMessage`** ids are concatenated into **`aria-describedby`** on the input when rendered.
- **`InputField.UnitSelect`** uses **`Select`** with an **`aria-label`** on the unit control; **`aria-controls`** on the password toggle (in **`PasswordInputField`**) targets the input id—pattern is handled by **`PasswordInputField`**, not raw **`InputField`**.

### Content

- **Help** should constrain or explain format (without duplicating the label).
- **Errors** should be specific and actionable; show after interaction or submit, clear when fixed.

### Implementation cautions

- **Unique `id`**: When **`id`** is omitted, root falls back to a **shared default string** (`dew-input-field`). **Always pass a stable unique `id` per instance** on a screen with multiple fields.
- **Suffix text** is visual only—the value is **not** auto-appended on submit (append on submit in your form layer if needed).

---

## TypeScript Types

```tsx
import { InputField } from '@freshworks/dew-components';
import type {
	IInputFieldRootProps,
	IInputFieldLabelProps,
	IInputFieldInputProps,
	IInputFieldUnitSelectProps,
	IFormMessageProps,
} from '@freshworks/dew-components';
```

### `InputField` (root) — `IInputFieldRootProps`

| Prop              | Type        | Default                 | Purpose                                                               |
| ----------------- | ----------- | ----------------------- | --------------------------------------------------------------------- |
| **`children`**    | `ReactNode` | —                       | Composition of slots.                                                 |
| **`className`**   | `string`    | —                       | Root wrapper classes.                                                 |
| **`hasError`**    | `boolean`   | `false`                 | Error UI + **`aria-invalid`** on input via context.                   |
| **`disabled`**    | `boolean`   | `false`                 | Disables input and suffix affordances driven by context.              |
| **`required`**    | `boolean`   | `false`                 | **`required`** + **`aria-required`** on input.                        |
| **`id`**          | `string`    | **`'dew-input-field'`** | Base id for label / input / hint / error **(override per instance)**. |
| **`data-testid`** | `string`    | `'input-field-root'`    | Test hook.                                                            |

### `InputField.Label` — `IInputFieldLabelProps`

| Prop              | Type        | Purpose                                                            |
| ----------------- | ----------- | ------------------------------------------------------------------ |
| **`children`**    | `ReactNode` | Label content.                                                     |
| **`className`**   | `string`    | Optional classes.                                                  |
| **`required`**    | `boolean`   | Shows required indicator in label (**pair with root `required`**). |
| **`iconPrefix`**  | `IconName`  | Icon before label text (design: small label-row icon).             |
| **`iconSuffix`**  | `IconName`  | Icon after label text.                                             |
| **`data-testid`** | `string`    | Default `'input-field-label'`.                                     |

### `InputField.Field` — `IFormMessageProps`

Wrapper for border/hover/focus/disabled/error chrome. Props: **`children`**, **`className`**, **`data-testid`** (default `'input-field-field'`).

### `InputField.Input` — `IInputFieldInputProps`

Extends **`Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' \| 'id' \| 'disabled' \| 'aria-invalid' \| 'aria-required'>`** plus:

| Prop           | Type                                                                                   | Default    | Purpose                                                                                        |
| -------------- | -------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------- |
| **`noBorder`** | `boolean`                                                                              | **`true`** | Borderless input; **field** draws border (inline-edit pattern when combined with **`Field`**). |
| **`onChange`** | `(value: number \| string \| undefined, event: ChangeEvent<HTMLInputElement>) => void` | —          | Value-first signature; **`type="number"`** (and **`decimal`**) coerce to \*\*`number           | undefined`** (empty → **`undefined`\*\*). |

Other HTML input attributes (**`type`**, **`placeholder`**, **`value`**, **`name`**, **`autoComplete`**, **`maxLength`**, …) pass through except the omitted controlled keys above.

### `InputField.Prefix` / `InputField.Suffix` — `IFormMessageProps`

| Slot       | `data-testid` default                                                                |
| ---------- | ------------------------------------------------------------------------------------ |
| **Prefix** | `'input-field-prefix'`                                                               |
| **Suffix** | `'input-field-suffix'` (**suffix** disables with field when **`disabled`** on root). |

### `InputField.UnitSelect` — `IInputFieldUnitSelectProps`

| Prop               | Type                     | Purpose                                                                         |
| ------------------ | ------------------------ | ------------------------------------------------------------------------------- |
| **`units`**        | `string[]`               | Options list (**≥ 2 typical** per design).                                      |
| **`defaultUnit`**  | `string`                 | Initial selection (**uncontrolled**).                                           |
| **`value`**        | `string`                 | **Controlled** selected unit.                                                   |
| **`onUnitChange`** | `(unit: string) => void` | Selection change (**does not mutate the numeric input value**—consumer merges). |
| **`name`**         | `string`                 | Renders **`input type="hidden"`** so **FormData** includes the unit.            |
| **`onBlur`**       | `() => void`             | Fires when focus leaves trigger + dropdown (touch/touched parity for forms).    |
| **`data-testid`**  | `string`                 | Default `'input-field-unit-select'`.                                            |

### `InputField.HelpText` / `InputField.ErrorMessage` — `IFormMessageProps`

Default test ids **`'input-field-help'`** / **`'input-field-error'`**. Mounting **`HelpText`** registers hint id for **`aria-describedby`**.

---

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```tsx
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';

import { InputField } from '@freshworks/dew-components';
```

**`InputField.UnitSelect`** is implemented with **`Select`** from **`@freshworks/dew-components`**—ensure your app loads Dew CSS tokens as above.

---

## Examples

### Labeled single line with label-row icon + helper

```tsx
import { InputField } from '@freshworks/dew-components';

export function DomainField() {
	return (
		<InputField id='account-domain'>
			<InputField.Label iconPrefix='GlobalInternet'>Website URL</InputField.Label>
			<InputField.Field>
				<InputField.Input name='website' placeholder='www.example.com' type='url' />
			</InputField.Field>
			<InputField.HelpText>Use HTTPS in production.</InputField.HelpText>
		</InputField>
	);
}
```

### Error state + error message slot

```tsx
import { useState } from 'react';
import { InputField } from '@freshworks/dew-components';

export function EmailWithValidation() {
	const [value, setValue] = useState('');
	const invalid = value.length > 0 && !value.includes('@');

	return (
		<InputField id='signup-email' hasError={invalid} required>
			<InputField.Label required>Work email</InputField.Label>
			<InputField.Field>
				<InputField.Input
					type='email'
					value={value}
					onChange={(v) => setValue(String(v ?? ''))}
					autoComplete='email'
				/>
			</InputField.Field>
			<InputField.HelpText>We use this for login.</InputField.HelpText>
			{invalid && <InputField.ErrorMessage>Enter a valid email.</InputField.ErrorMessage>}
		</InputField>
	);
}
```

### Suffix text (consumer owns submitted value shape)

```tsx
import { useState } from 'react';
import { InputField } from '@freshworks/dew-components';

export function DomainWithSuffixSubmit() {
	const [inputValue, setInputValue] = useState('');
	const suffix = '.com';

	const handleSubmit = () => {
		const final = `${inputValue}${suffix}`;
		console.log(final);
	};

	return (
		<form
			onSubmit={(e) => {
				e.preventDefault();
				handleSubmit();
			}}
		>
			<InputField id='suffix-domain'>
				<InputField.Label>Domain name</InputField.Label>
				<InputField.Field>
					<InputField.Input
						placeholder='yoursite'
						value={inputValue}
						onChange={(v) => setInputValue(String(v ?? ''))}
						name='domainBase'
					/>
					<InputField.Suffix>{suffix}</InputField.Suffix>
				</InputField.Field>
				<InputField.HelpText>
					Type the host without the suffix; append on save if needed.
				</InputField.HelpText>
			</InputField>
		</form>
	);
}
```

### Numeric value + controlled `UnitSelect` + hidden `name` for unit

```tsx
import { useState } from 'react';
import { InputField } from '@freshworks/dew-components';

const UNITS = ['lbs', 'kg', 'gms'] as const;

export function WeightField() {
	const [amount, setAmount] = useState('');
	const [unit, setUnit] = useState<string>(UNITS[0]);

	return (
		<InputField id='parcel-weight'>
			<InputField.Label>Weight</InputField.Label>
			<InputField.Field>
				<InputField.Input
					type='number'
					inputMode='decimal'
					placeholder='0'
					value={amount}
					onChange={(v) => setAmount(v === undefined ? '' : String(v))}
					name='weightAmount'
				/>
				<InputField.UnitSelect
					units={[...UNITS]}
					value={unit}
					onUnitChange={(u) => setUnit(u)}
					name='weightUnit'
				/>
			</InputField.Field>
			<InputField.HelpText>
				Numeric amount and unit post separately—you combine downstream.
			</InputField.HelpText>
		</InputField>
	);
}
```

### Advanced customization — label-row icons toggled + inline-edit style input

Compose **`iconPrefix`** / **`iconSuffix`** on **`Label`** with optional **`Prefix`** SVG or **`Icon`**—same slot pattern as the icon examples earlier on this page.

---

## Usecases

### 1. Settings form with contextual label icon + field prefix

Use **`Label iconSuffix='CircleInfo'`** (paired with **`Tooltip`** elsewhere if needed—only **`Icon`** is built into **`Label`** here) plus **`Prefix`** **`Icon`** **`Search`** patterns from **`PlaygroundWithIcons`** to align with Tiger layout guidance in **`docs/spec.md`**.

### 2. Localization or unit-aware numbers

Combine **`InputField.Input`** **`type='number'`** with **`UnitSelect`**; **`onUnitChange`** triggers conversion while **`value`** on the select stays canonical for SSR/hydration (see **`WithSuffixAsOptions`**).

### 3. Custom validation and screen readers

Set **`hasError`** when your schema fails; render **`ErrorMessage`** when invalid; preserve **`HelpText`** so **`aria-describedby`** gathers **both** ids when presence flags allow.

**Additional scenarios (abbreviated):** disabled state disables **`Suffix`** styling via context; **`data-testid`** overrides for E2E; **`readOnly`** on input for immutable display chips; programmatic focus via **`ref`** on **`InputField.Input`**.

## Related

Form-field family — keep **separate** documentation topics; cross-link whenever you describe patterns that span primitives:

| Documentation topic      | Role                                                                                           |
| ------------------------ | ---------------------------------------------------------------------------------------------- |
| **`TextField`**          | Flat API for labeled **single-line** text when you do **not** need prefix/suffix/`UnitSelect`. |
| **`TextAreaField`**      | **Multi-line** compound field (label, field chrome, **`TextArea`**).                           |
| **`PasswordInputField`** | **`InputField`** composition + **show/hide** **`IconButton`** suffix.                          |

For **`InputField.UnitSelect`**, **`Select`** is the underlying bounded list primitive—see **`Select`** documentation when customizing option templates.

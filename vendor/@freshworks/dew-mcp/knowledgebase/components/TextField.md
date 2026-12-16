# TextField

## Component name

**TextField** (documentation topic: `TextField`)

- **Package:** **`TextField`**, **`ITextFieldProps`** from **`@freshworks/dew-components`** (flat labeled single-line field built on the internal **`InputField`** pattern).

---

## Description

**TextField** bundles **label**, **single-line native `<input>`**, optional **help** and **error** text into one **flat prop API** built on the **`InputField`** compound pattern internally. It is the default choice for **email, name, URL, tel, search, and simple numeric** single-line entry when you **do not** need **prefix/suffix slots**, **`UnitSelect`**, or custom label icon composition.

When you need those slots, switch to **`InputField`** directly. For **hidden password** with show/hide control use **`PasswordInputField`**; for **multi-line** copy use **`TextAreaField`** (see **Related**).

---

## Design & content guidelines

_No `DesignAndContentGuidelines.mdx` in `InputFields/TextField/`._ Follow the **`InputField`** product spec (**`InputFields/InputField/docs/spec.md`**) for states, typography, spacing, label placement, error/hint layering, and **WCAG** expectations.

### API-specific notes

- **`label`** is **required** (string); **`InputField.Label`** is rendered with **`required`** mirroring root **`required`**.
- **`helpText`** renders **`InputField.HelpText`** when truthy; **`errorMessage`** renders **only when **`hasError`** is true** (same pattern as **`PasswordInputField`**).
- **`id`** defaults via **`useId()`** when omitted—**prefer explicit stable ids** for integration tests and label association in complex pages.
- **`onChange`** matches **`InputField.Input`**: **`(value, event)`** with **`number | undefined`** for **`type='number'`** when empty/non-numeric per **`Input`** base.

### Accessibility

Inherited from **`InputField`**: **`htmlFor`/id pairing**, **`aria-invalid`**, **`aria-describedby`** for hint and error ids, **`aria-required`** when **`required`**.

---

## TypeScript Types

```tsx
import { TextField } from '@freshworks/dew-components';
import type { ITextFieldProps } from '@freshworks/dew-components';
```

### `ITextFieldProps`

Extends `Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'id' | 'disabled' | 'required'>` and adds Dew field chrome:

| Prop               | Type                                                                                   | Default                                              | Purpose                                                                              |
| ------------------ | -------------------------------------------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------ |
| **`label`**        | `string`                                                                               | —                                                    | **Required** visible label (sentence case recommended).                              |
| **`id`**           | `string`                                                                               | auto (`useId`)                                       | Associate label + aria ids; prefer explicit **`id`** in prod UIs with many fields.   |
| **`hasError`**     | `boolean`                                                                              | `false`                                              | Border + **`aria-invalid`**.                                                         |
| **`disabled`**     | `boolean`                                                                              | `false`                                              | Non-interactive.                                                                     |
| **`required`**     | `boolean`                                                                              | `false`                                              | Asterisk + native required (**`label`** shows **`required`** styling).               |
| **`helpText`**     | `string`                                                                               | —                                                    | Persistent hint (**`aria-describedby`**).                                            |
| **`errorMessage`** | `string`                                                                               | —                                                    | Shown only if **`hasError`** is true (**`aria-describedby`** includes error region). |
| **`className`**    | `string`                                                                               | —                                                    | Passes to **`InputField`** root.                                                     |
| **`onChange`**     | `(value: number \| string \| undefined, event: ChangeEvent<HTMLInputElement>) => void` | —                                                    | Value-first **`onChange`**.                                                          |
| **`data-testid`**  | `string`                                                                               | **`'text-field-root'`** (`TEXT_FIELD_TEST_IDS.ROOT`) | E2E hook on root.                                                                    |

All other **allowed** input attributes from the **`Omit`** spread (e.g. **`type`**, **`placeholder`**, **`name`**, **`value`**, **`defaultValue`**, **`autoComplete`**, **`maxLength`**, **`min`**, **`max`**, **`step`**, **`inputMode`**) pass through to **`InputField.Input`**.

**Not on `ITextFieldProps`:** top-level **`id`/`disabled`/`required`** are **not** double-listed inside the HTML bag—use the explicit **`id`/`disabled`/`required`** props above instead of duplicates.

---

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```tsx
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';

import { TextField } from '@freshworks/dew-components';
```

---

## Examples

### Playground-aligned default (email + help)

```tsx
import { TextField } from '@freshworks/dew-components';

export function EmailFieldDemo() {
	return (
		<div className='fw-w-[320px]'>
			<TextField
				id='tf-playground'
				label='Email'
				type='email'
				placeholder='you@company.com'
				hasError={false}
				disabled={false}
				required={false}
				helpText={"We'll never share your email."}
				errorMessage='Please enter a valid email address.'
			/>
		</div>
	);
}
```

### Required signup field with helper only

Minimal labeled single-line field.

```tsx
import { TextField } from '@freshworks/dew-components';

export function NewsletterEmail() {
	return (
		<TextField
			id='tf-basic'
			label='Email'
			type='email'
			placeholder='you@company.com'
			required
			helpText="We'll never share your email."
			name='email'
			autoComplete='email'
		/>
	);
}
```

### Validation error messaging

Error styling: border + **`aria-invalid`** plus linked error region.

```tsx
import { TextField } from '@freshworks/dew-components';

export function EmailInvalidDemo() {
	return (
		<TextField
			id='tf-error'
			label='Email'
			type='email'
			defaultValue='not-an-email'
			hasError
			required
			errorMessage='Please enter a valid email address.'
		/>
	);
}
```

### Controlled input with **`onChange`**

```tsx
import { useState } from 'react';
import { TextField } from '@freshworks/dew-components';

export function ControlledPhone() {
	const [digits, setDigits] = useState('');

	return (
		<TextField
			id='ticket-phone'
			label='Callback number'
			type='tel'
			inputMode='tel'
			value={digits}
			onChange={(v) => setDigits(String(v ?? ''))}
			helpText='Include country code.'
		/>
	);
}
```

---

## Usecases

### 1. React Hook Form / Controller

Treat **`TextField`** as one control: map **`hasError`** to field state, **`errorMessage`** to **`fieldState.error?.message`**, **`onChange`** to **`field.onChange`** via **`Controller`** payload (value-first **`onChange`** lines up cleanly).

### 2. Native **`form`** POST

Provide **`name`** on **`TextField`**; it forwards to **`InputField.Input`** for **`FormData`**.

### 3. Accessible required collection

Ensure **`required`** + meaningful **`label`** text; **`errorMessage`** only when **`hasError`** avoids silent **`aria-invalid`** without copy.

**Additional scenarios (abbreviated):** **`type='number'`** with min/max **`step`**; **`type='search'`** clearing patterns; stacking multiple **`TextField`** rows with vertical gap **`fw-gap-200`**; disabling sections with **`disabled`** + contextual **`InlineMessage`** (see **`InlineMessage`** documentation).

## Related

| Documentation topic      | When to prefer                                                                                                                                            |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`InputField`**         | Prefix/suffix **`Field`** slots, **`UnitSelect`**, label **`iconPrefix`/`iconSuffix`**, fully custom compound layout while keeping Dew field chrome/a11y. |
| **`TextAreaField`**      | Multi-line (**`<textarea>`**) with same label/help/error anatomy.                                                                                         |
| **`PasswordInputField`** | **`type='password'`** + built-in reveal toggle—use instead of reinventing **`InputField`** suffix **`IconButton`**.                                       |

Also see **`Checkbox`**, **`Select`**, **`RadioGroup`** for non-text controls in the same form.

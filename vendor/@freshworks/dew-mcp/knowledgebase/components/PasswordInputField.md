# PasswordInputField

## Component name

**PasswordInputField** (documentation topic: `PasswordInputField`)

- **Package:** **`PasswordInputField`**, **`IPasswordInputFieldProps`** from **`@freshworks/dew-components`**.

---

## Description

**PasswordInputField** is a **thin convenience component** atop **`InputField`**: renders **label**, **masked input** (**`type='password'`** by default), **help** and optional **validation error** copy, plus a trailing **`IconButton`** in **`InputField.Suffix`** toggling between **show** and **hide** with **`aria-label`** (`Show password` / `Hide password`) and **`aria-controls`** pointing at the governed input **id**.

Use it wherever users **type passwords** once or twice (signup, login, credential rotation). Compose **`InputField`** manually only if Dew’s toggle semantics are insufficient (rare). For **everything else textual** prefer **`TextField`** or **`TextAreaField`** (see **Related**).

---

## Design & content guidelines

_No `DesignAndContentGuidelines.mdx` in `PasswordInputField/`._ UX follows **`InputField/docs/spec.md`** password column: **masked default**, **visibility control** in suffix, **32px** field height, **label above**, **help/error** below with **token-based** error color on **`hasError`**.

### Behavior notes

- Toggle **does not submit** forms — **`IconButton`** **`type='button'`** (implicit in **`IconButton`** usage).
- Internal state **`showPassword`** flips **`InputField.Input`** between **`password`** / **`text`**.
- **`errorMessage`** shows **only when **`hasError`** is **`true`** (same coupling as **`TextField`\*\*).

### Accessibility

- Toggle exposes conversational **`aria-label`** strings (see **TypeScript Types** / shipped behavior).
- **`aria-controls`** references the **`id`** of the **`Input`** (prop **`id`** or generated **`useId()`** fallback).
- Base **`aria-invalid`**, **`aria-describedby`**, **`aria-required`** come from **`InputField`** plumbing.

### **`autoComplete`** and security

Prefer meaningful **`autoComplete`** values (**`current-password`**, **`new-password`**) for password managers; **`IPasswordInputFieldProps`** inherits remaining safe **`InputHTMLAttributes`** fields (**`pattern`**, **`minLength`**, **`maxLength`**, **`name`**) except **`type`** (fixed internally) and the standard omitted keys on the interface.

---

## TypeScript Types

```tsx
import { PasswordInputField } from '@freshworks/dew-components';
import type { IPasswordInputFieldProps } from '@freshworks/dew-components';
```

### `IPasswordInputFieldProps`

Extends `Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'type' | 'id' | 'disabled' | 'required'>` plus:

| Prop               | Type                                                                                   | Default                                                                                                               | Purpose                                                                                                                                         |
| ------------------ | -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| **`label`**        | `string`                                                                               | —                                                                                                                     | **Required** label string.                                                                                                                      |
| **`id`**           | `string`                                                                               | auto (`useId`)                                                                                                        | Input id + toggle **`aria-controls`** target; use explicit ids in multi-password screens.                                                       |
| **`hasError`**     | `boolean`                                                                              | `false`                                                                                                               | Error visuals + **`aria-invalid`**.                                                                                                             |
| **`disabled`**     | `boolean`                                                                              | `false`                                                                                                               | Disables input **and toggle** (**`disabled`** forwarded to **`IconButton`**).                                                                   |
| **`required`**     | `boolean`                                                                              | `false`                                                                                                               | Native **`required`** + asterisk (**`Label required`** wired internally).                                                                       |
| **`helpText`**     | `string`                                                                               | —                                                                                                                     | Rendered **`InputField.HelpText`**.                                                                                                             |
| **`errorMessage`** | `string`                                                                               | —                                                                                                                     | Rendered **`InputField.ErrorMessage`** only when **`hasError`** is true.                                                                        |
| **`className`**    | `string`                                                                               | —                                                                                                                     | Root **`InputField`**.                                                                                                                          |
| **`onChange`**     | `(value: number \| string \| undefined, event: ChangeEvent<HTMLInputElement>) => void` | —                                                                                                                     | Same **`onChange`** contract as **`InputField.Input`** (**password mode still receives **`string`** values** via the **`Input`** base handler). |
| **`data-testid`**  | `string`                                                                               | **`'password-input-field-root'`** (`PASSWORD_INPUT_FIELD_TEST_IDS.ROOT`) — toggle **`'password-input-field-toggle'`** | Testing hooks                                                                                                                                   |

Props **explicitly destructured / forwarded** through current implementation (**`placeholder`**, **`autoComplete`**, **`name`**, **`defaultValue`**, **`value`**, **`maxLength`**, **`minLength`**, **`pattern`**) behave like **`InputHTMLAttributes`**; omit **`type`**—component controls it via visibility state.

---

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```tsx
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';

import { PasswordInputField } from '@freshworks/dew-components';
```

**`PasswordInputField`** imports **`IconButton`** from **`Button`** — the same Dew component styles apply to both.

---

## Examples

### Labels, help text, and error state

```tsx
import { PasswordInputField } from '@freshworks/dew-components';

export function PasswordDemo() {
	return (
		<div className='fw-w-[320px]'>
			<PasswordInputField
				id='pwd-playground'
				label='Password'
				placeholder='Enter password'
				hasError={false}
				disabled={false}
				required={false}
				helpText='Must be at least 8 characters with a number.'
				errorMessage='Password must be at least 8 characters.'
				name='password'
				autoComplete='new-password'
			/>
		</div>
	);
}
```

### Required + helper text

```tsx
import { PasswordInputField } from '@freshworks/dew-components';

export function SignupPassword() {
	return (
		<PasswordInputField
			id='pwd-basic'
			label='Password'
			placeholder='Enter password'
			required
			helpText='Must be at least 8 characters with a number.'
			name='password'
			autoComplete='new-password'
		/>
	);
}
```

### Invalid password

**`hasError`** + **`errorMessage`**:

```tsx
import { PasswordInputField } from '@freshworks/dew-components';

export function PasswordTooWeak() {
	return (
		<PasswordInputField
			id='pwd-error'
			label='Password'
			defaultValue='short'
			hasError
			required
			errorMessage='Password must be at least 8 characters.'
			minLength={8}
		/>
	);
}
```

### Controlled password with **`onChange`**

```tsx
import { useState } from 'react';
import { PasswordInputField } from '@freshworks/dew-components';

export function ControlledPwd() {
	const [pwd, setPwd] = useState('');

	return (
		<PasswordInputField
			id='acct-password'
			label='Account password'
			value={pwd}
			onChange={(v) => setPwd(String(v ?? ''))}
			autoComplete='current-password'
			helpText='Used to confirm sensitive changes.'
		/>
	);
}
```

---

## Usecases

### 1. Login + signup pair

Distinct **`autoComplete`** values (**`current-password`** vs **`new-password`**) and unique **`id`s** (**`login-password`** / **`signup-password`**) preserve password manager fidelity and toggle **`aria-controls`** pairing.

### 2. Change-password flow with pattern validation

Pass **`pattern`**, **`minLength`**, and rely on **`hasError`** from form library after submit while **`HelpText`** states composition rules plainly.

### 3. Disabled maintenance mode

Toggle **`disabled`** with contextual **`Banner`**/`InlineMessage` elsewhere because **`aria-disabled`** is not separately exposed beyond native disabled semantics on input + button.

**Additional scenarios (abbreviated):** integrating strength meters as sibling components (not inside **`Suffix`**—avoid breaking toggle layout); internationalizing toggle **`aria-label`** may require product-specific **`Suffix`** / wrapper copy—the defaults are fixed English strings in the shipped component.

## Related

| Documentation topic | Role                                                                                                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`InputField`**    | **`PasswordInputField`** = **`InputField`** + **`IconButton`** + visibility **state** — compose **`InputField`** yourself when the suffix is not the standard eye toggle. |
| **`TextField`**     | Non-secret single-line **`input`** UX (no masking/toggle responsibilities).                                                                                               |
| **`TextAreaField`** | Paragraph entry—never appropriate for credential strings.                                                                                                                 |

**`Button`** (**`IconButton`**) documentation may help when customizing adjacent actions (though prefer **not** patching **`PasswordInputField`** internals fork-free).

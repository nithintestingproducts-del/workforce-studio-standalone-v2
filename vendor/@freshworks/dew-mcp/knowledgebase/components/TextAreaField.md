# TextAreaField

## Component name

**TextAreaField** (documentation topic: `TextAreaField`)

**Public API:** **`TextAreaField`** compound from **`@freshworks/dew-components`** with slot types **`ITextAreaFieldRootProps`**, **`ITextAreaFieldLabelProps`**, **`ITextAreaFieldTextAreaProps`**, **`IFormMessageProps`** (see **TypeScript Types**).

---

## Description

**TextAreaField** mirrors **`InputField`**’s compound model for **`HTMLTextAreaElement`**: **root context** wires **stable ids**, **`aria-invalid`**, **`aria-describedby`**, **`aria-required`**, and **disabled/error** visuals across **`Label`**, bordered **`Field`**, **`TextArea`**, **`HelpText`**, and **`ErrorMessage`**.

Use it for descriptions, ticket notes, long comments, feedback, or anything **multi-line** where line breaks matter. Prefer **`TextField`** or **`InputField`** for constrained single-line data (email/URL/name) and **`PasswordInputField`** for secrets (see **Related**).

---

## Design & content guidelines

Distilled from **`TextAreaFieldDesignAndContentGuidelines.mdx`** and **`docs/spec.md`**.

### When to use

| Use **TextAreaField** for                 | Avoid for                                                     |
| ----------------------------------------- | ------------------------------------------------------------- |
| Long-form free text, unpredictable length | Short single-line values → **`InputField`** / **`TextField`** |
| Paragraphs needing line breaks            | Structured tokens (phone/URL/email) → **`TextField`**         |
| Open-ended feedback                       | Full rich-text formatting → dedicated editor                  |

### Rows and height

- Set **`rows`** on **`TextAreaField.TextArea`** to match expected content (**3–4** short notes, **6–8** longer bodies per MDX guidance).
- Do not trap users in a **`rows={2}`** box when editing multi-paragraph text.

### Required and error UX

- Set **`required`** on **both** **`TextAreaField`** root **`required`** prop **and** **`TextAreaField.Label required`** when the field must be visually and semantically mandatory.
- Show errors **after blur or submit**, not aggressively on first keystroke; **`HelpText`** can remain mounted alongside **`ErrorMessage`** (**`aria-describedby`** may reference both IDs when rendered).

### Disabled

- Prefer visible disabled textarea with explanation (**`Tooltip`** / **`InlineMessage`**) if “why disabled” matters.

### Content

- Labels: noun phrases (“Description”, **not** “Write a description”), sentence case, specific headings (“Reason for cancellation”).
- Placeholders: short prompts or examples (**ellipsis** acceptable), **never** substitute for visible label copy.
- Help: constraints (“Max 500 characters”), one sentence.
- Errors: specific remediation (“Minimum 20 characters”), plain language.

### Accessibility

- Visible label mandatory; linkage via **`htmlFor`/id**.
- **`aria-invalid`**, **`aria-required`**, and **`aria-describedby`** are owned by **`TextAreaField`** internals when props/slots rendered.

---

## TypeScript Types

```tsx
import { TextAreaField } from '@freshworks/dew-components';
import type {
	ITextAreaFieldRootProps,
	ITextAreaFieldLabelProps,
	ITextAreaFieldTextAreaProps,
	IFormMessageProps,
} from '@freshworks/dew-components';
```

### Root — `ITextAreaFieldRootProps`

| Prop              | Type        | Default                    | Purpose                                                                                  |
| ----------------- | ----------- | -------------------------- | ---------------------------------------------------------------------------------------- |
| **`children`**    | `ReactNode` | —                          | Slot composition.                                                                        |
| **`className`**   | `string`    | —                          | Root wrapper (`data-dew` on div).                                                        |
| **`hasError`**    | `boolean`   | `false`                    | Error visuals + **`aria-invalid`**.                                                      |
| **`disabled`**    | `boolean`   | `false`                    | Disables textarea (and related styles).                                                  |
| **`required`**    | `boolean`   | `false`                    | **`aria-required`** on textarea (pair with a visible required indicator on **`Label`**). |
| **`id`**          | `string`    | **`'dew-textarea-field'`** | Override per instance (**multiple visible fields need distinct ids**).                   |
| **`data-testid`** | `string`    | `'text-area-field-root'`   | Automation.                                                                              |

### `TextAreaField.Label` — `ITextAreaFieldLabelProps`

| Prop              | Type        | Purpose                            |
| ----------------- | ----------- | ---------------------------------- |
| **`children`**    | `ReactNode` | Label text.                        |
| **`className`**   | `string`    | Optional classes.                  |
| **`required`**    | `boolean`   | Required indicator.                |
| **`data-testid`** | `string`    | Default `'text-area-field-label'`. |

### `TextAreaField.Field` — `IFormMessageProps`

Border/focus/error wrapper: **`children`**, **`className`**, **`data-testid`** (default `'text-area-field-field'`).

### `TextAreaField.TextArea` — `ITextAreaFieldTextAreaProps`

Extends **`Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange' | 'id' | 'disabled' | 'aria-invalid' | 'aria-required'>`** plus:

| Prop           | Type                                                               | Default    | Purpose                                        |
| -------------- | ------------------------------------------------------------------ | ---------- | ---------------------------------------------- |
| **`noBorder`** | `boolean`                                                          | **`true`** | Borderless textarea (border from **`Field`**). |
| **`onChange`** | `(value: string, event: ChangeEvent<HTMLTextAreaElement>) => void` | —          | **`value`** is **`e.target.value`**.           |

### `HelpText` / `ErrorMessage` — `IFormMessageProps`

Default test ids **`'text-area-field-help'`** and **`'text-area-field-error'`**; **`ErrorMessage`** participates in **`role="alert"`** via shared primitives.

---

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```tsx
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';

import { TextAreaField } from '@freshworks/dew-components';
```

---

## Examples

### Default (label + bordered field + textarea)

Default label + field composition.

```tsx
import { TextAreaField } from '@freshworks/dew-components';

export function DescriptionField() {
	return (
		<TextAreaField id='textarea-default'>
			<TextAreaField.Label>Description</TextAreaField.Label>
			<TextAreaField.Field>
				<TextAreaField.TextArea placeholder='Enter a description...' rows={4} name='description' />
			</TextAreaField.Field>
		</TextAreaField>
	);
}
```

### Help text

With helper text under the field.

```tsx
import { TextAreaField } from '@freshworks/dew-components';

export function NotesWithHint() {
	return (
		<TextAreaField id='textarea-help'>
			<TextAreaField.Label>Notes</TextAreaField.Label>
			<TextAreaField.Field>
				<TextAreaField.TextArea placeholder='Add any relevant notes...' rows={4} />
			</TextAreaField.Field>
			<TextAreaField.HelpText>Markdown is supported.</TextAreaField.HelpText>
		</TextAreaField>
	);
}
```

### Required

Required field (root **`required`** + **`Label required`**).

```tsx
import { TextAreaField } from '@freshworks/dew-components';

export function FeedbackRequired() {
	return (
		<TextAreaField id='textarea-required' required>
			<TextAreaField.Label required>Feedback</TextAreaField.Label>
			<TextAreaField.Field>
				<TextAreaField.TextArea placeholder='Tell us what you think...' rows={4} name='feedback' />
			</TextAreaField.Field>
		</TextAreaField>
	);
}
```

### Error messaging

**`hasError`** with **`ErrorMessage`** visible.

```tsx
import { TextAreaField } from '@freshworks/dew-components';

export function CommentsTooShort() {
	return (
		<TextAreaField id='textarea-error' hasError>
			<TextAreaField.Label>Comments</TextAreaField.Label>
			<TextAreaField.Field>
				<TextAreaField.TextArea value='Too short' readOnly rows={4} />
			</TextAreaField.Field>
			<TextAreaField.ErrorMessage>Minimum 20 characters required.</TextAreaField.ErrorMessage>
		</TextAreaField>
	);
}
```

### Disabled

Disabled root + input.

```tsx
import { TextAreaField } from '@freshworks/dew-components';

export function SummaryReadOnlyVisual() {
	return (
		<TextAreaField id='textarea-disabled' disabled>
			<TextAreaField.Label>Summary</TextAreaField.Label>
			<TextAreaField.Field>
				<TextAreaField.TextArea placeholder='Not editable' rows={4} />
			</TextAreaField.Field>
		</TextAreaField>
	);
}
```

### Controlled value with **`resize`**

Use standard **`textarea`** attributes allowed through **`TextAreaField.TextArea`** (e.g. **`style={{ resize: 'vertical' }}`** unless design locks resize globally).

---

## Usecases

### 1. CRM case notes under character counter

Compose **`HelpText`** with externally computed **`remaining`** string; **`maxLength`** on **`TextArea`** enforces typing cap while **`ErrorMessage`** shows server-side breaches.

### 2. Long-form escalation reason

Combine **`required`**, **`rows={8}`**, and **`readOnly`** only when quoting prior submission (matching **`ErrorState`** pattern temporarily).

### 3. Playground parity

Toggle **`hasError`** to conditionally mount **`ErrorMessage`**—prefer the same **`&&`** pattern instead of hiding errors while **`hasError`** remains true.

**Additional scenarios (abbreviated):** auto-growing height via external libs while keeping **`noBorder`**; **`aria-describedby`** merge if you manually pass **`aria-describedby`** (**append** thoughtfully—compound joins hint/error automatically); IME-heavy languages—avoid premature validation overlays.

## Related

| Documentation topic      | Relationship                                                                                             |
| ------------------------ | -------------------------------------------------------------------------------------------------------- |
| **`InputField`**         | Same compound slot pattern for **`input`** primitives—reference when migrating single-line ⇄ multi-line. |
| **`TextField`**          | Fast path **single-line** labeled field without manual slot JSX.                                         |
| **`PasswordInputField`** | Specialized single-line masking + toggle—not for paragraphs.                                             |

Disambiguation: **`TextAreaField`** is the canonical Dew documentation topic for multi-line text (**`textarea`**); **`general`** maps informal names like **`TextArea`** → **`TextAreaField`**.

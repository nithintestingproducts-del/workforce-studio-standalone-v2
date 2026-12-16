# Attachment

## Component name

- **Documentation topic:** `Attachment`
- **Runtime:** **`Attachment`** from **`@freshworks/dew-components`**. File row types and **`IAttachmentProps`**: **TypeScript Types**.

## Description

`Attachment` is a **controlled** file-upload surface: a hidden native `<input type="file">` opened via a **`HyperlinkButton`** “Attach files” control, optional **drag-and-drop** when **`variant="dropzone"`**, and a **file list** with per-row remove, optional **loading** (`Spinner`) and **error** (`role="alert"`) UI driven by `IAttachmentFile.state` / `errorMessage`.

Use **inline** (omit `variant`) when upload is secondary or space is tight; use **`variant="dropzone"`** for primary flows, bulk adds, drop target, optional **`helpText`**, and **Remove all** (`onRemoveAll`). Consumers own `files` and wire **`onFilesChange`**, **`onRemove`**, and (dropzone) **`onRemoveAll`**; built-in checks call **`onError`** for rejects without mutating your list.

## Design & content guidelines

Summarized from `AttachmentInlineDesignAndContentGuidelines.mdx`, `AttachmentDropzoneDesignAndContentGuidelines.mdx`, and **`Docs/spec.md`** where applicable—behavior matches the **`Attachment`** API (**inline** and **dropzone** variants) described in this documentation.

### When to use

- **Inline:** optional/secondary upload, compact layouts (sidebar, drawer, inline editor), smaller counts; **no** drag-and-drop.
- **Dropzone:** primary upload, multiple files, drag-and-drop; supports **`helpText`** and **Remove all**.

### Inline vs dropzone

|               | Inline                             | Dropzone                                                     |
| ------------- | ---------------------------------- | ------------------------------------------------------------ |
| `variant`     | omitted / `undefined`              | `'dropzone'`                                                 |
| Drag-and-drop | not handled                        | `onDrop` / `onDragOver` / `onDragLeave` on `<section>`       |
| `helpText`    | **disallowed** (typed `never`)     | optional `ReactNode` below; root `aria-describedby` when set |
| `onRemoveAll` | **disallowed** (typed `never`)     | optional; “Remove all” **HyperlinkButton** when files exist  |
| Header row    | attach action + optional size hint | “Attachments” label + hint in a header row above the zone    |

### File states (`AttachmentFileState`)

| State     | What renders                                                                                            |
| --------- | ------------------------------------------------------------------------------------------------------- |
| `default` | Standard row styling                                                                                    |
| `loading` | `Spinner` **`size="sm"`** with `aria-label` **`Uploading ${file.name}`** next to the row remove control |
| `error`   | Error border + optional `<p role="alert">` when `errorMessage` is set                                   |

Design MDX describes loading as replacing the remove button; **shipped behavior** keeps the remove **`IconButton`** and places the spinner beside it.

### Validation

Order when files are processed: (1) **`maxFiles`** only when **`multiple`** — rejects with `ATTACHMENT_ERROR_TYPES.MAX_FILES_EXCEEDED`; (2) **`accept`** via **`matchesAccept`**; (3) **`maxFileSize`**; (4) **`validator`**. Each rejection calls **`onError`** with **`IAttachmentError`** (`type`, `message`, `file`). Accepted files invoke **`onFilesChange`** with **`IAttachmentFile[]`** rows using generated ids (name, size, lastModified, index, timestamp).

### Disabled

Root gets **`aria-disabled`** when `disabled`; attach, overlay, remove, and remove-all actions use component `disabled` props. Hidden file input is `disabled`.

### Content & i18n

- Prefer specific, actionable validation copy; override via **`translationMap`** (built-in defaults apply when **`translationMap`** is omitted).
- **`filesUploadedAnnouncement`** drives the polite **live region** (`aria-live="polite"` **`aria-atomic="true"`**).
- **`removeFileAriaLabel`** interpolates `{fileName}` for icon-only remove buttons.
- Surrounding headings / **`helpText`** (dropzone) should explain purpose and constraints; use **`name`** on the hidden input for forms.

### Accessibility (behavior)

- Attach actions are **`HyperlinkButton href="#"`** with **`preventDefault`** on click; **`aria-describedby`** points to the formatted size hint when **`maxFileSize`** is set and hint is rendered.
- Dropzone body is **`<section aria-label={translations.attachments}>`**; overlay button uses **`aria-label={translations.attachFiles}`** plus **`span.fw-sr-only`** with the same label.
- Hidden **`<input type="file">`**: **`fw-sr-only`**, **`tabIndex={-1}`**, **`aria-hidden="true"`** — keyboard path is through the attach controls.
- After removing a file, focus moves to the next/previous row’s remove control or the attach action.
- **`Docs/spec.md`** adds Figma/token-level notes; the runtime behavior above is what **`Attachment`** ships for consumers.

## TypeScript Types

**`IAttachmentProps`**, **`IAttachmentFile`**, **`AttachmentFileState`**, translation and error types for props, **`files`** rows, and validation.

### `AttachmentFileState`

`'default' | 'error' | 'loading'`

### `IAttachmentFile`

| Field          | Type                  | Required | Description                                             |
| -------------- | --------------------- | -------- | ------------------------------------------------------- |
| `id`           | `string`              | yes      | Stable id for row keys and remove targeting             |
| `name`         | `string`              | yes      | Display name; drives extension / icon resolution        |
| `size`         | `number`              | yes      | Bytes; formatted with **`formatFileSize`** for UI       |
| `type`         | `string`              | no       | MIME; used if extension does not map to a docutype icon |
| `state`        | `AttachmentFileState` | no       | Default / error / loading treatment                     |
| `errorMessage` | `string`              | no       | Shown below row when `state === 'error'`                |

### `IAttachmentValidationError`

| Field     | Type     | Description                                                  |
| --------- | -------- | ------------------------------------------------------------ |
| `type`    | `string` | Consumer-defined code forwarded into `IAttachmentError.type` |
| `message` | `string` | Human-readable message                                       |

### `IAttachmentError`

| Field     | Type     | Description                                                                                          |
| --------- | -------- | ---------------------------------------------------------------------------------------------------- |
| `type`    | `string` | Built-in: `'max-files-exceeded' \| 'invalid-file-type' \| 'file-too-large'` or custom from validator |
| `message` | `string` | Interpolated or custom message                                                                       |
| `file`    | `File`   | Native file that failed                                                                              |

### `IAttachmentTranslationMap`

Keys (defaults from **`DEFAULT_TRANSLATIONS`**): **`attachFiles`**, **`attachments`**, **`dropHint`**, **`dropToUpload`**, **`fileSizeHint`** (`{maxSize}`), **`uploadedFilesCount`** (`{count}`), **`removeAll`**, **`removeFileAriaLabel`** (`{fileName}`), **`filesUploadedAnnouncement`** (`{count}`), **`fileTooLargeError`** (`{maxSize}`), **`maxFilesExceededError`** (`{maxFiles}`), **`invalidFileTypeError`**.

### `IAttachmentProps` (discriminated union)

Extends **`Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'onBlur' | 'onError'>`** so `className`, `id`, `style`, `aria-*`, etc. go to the root **`div`** ( **`ref`** forwarded to that root via **`useImperativeHandle`** ).

**Base (both variants):**

| Prop             | Type                                                 | Default        | Description                                                                 |
| ---------------- | ---------------------------------------------------- | -------------- | --------------------------------------------------------------------------- |
| `files`          | `IAttachmentFile[]`                                  | —              | Controlled list                                                             |
| `onFilesChange`  | `(added: IAttachmentFile[]) => void`                 | —              | Newly accepted files only                                                   |
| `onRemove`       | `(fileId: string) => void`                           | —              | Single-file remove                                                          |
| `multiple`       | `boolean`                                            | `false`        | File picker + batch; **`maxFiles` checked only if true**                    |
| `maxFiles`       | `number`                                             | —              | Cap when `multiple`                                                         |
| `maxFileSize`    | `number`                                             | —              | Bytes; hint rendered via **`formatHintSize`** in `fileSizeHint`             |
| `accept`         | `string`                                             | —              | Comma-separated rules: `.ext`, `mime/type`, or `category/*`                 |
| `validator`      | `(file: File) => IAttachmentValidationError \| null` | —              | After built-in checks                                                       |
| `translationMap` | `Partial<IAttachmentTranslationMap>`                 | —              | Merged with defaults                                                        |
| `onError`        | `(e: IAttachmentError) => void`                      | —              | Validation failures                                                         |
| `onBlur`         | `() => void`                                         | —              | Fires when focus leaves the root (capture blur; not between inner controls) |
| `name`           | `string`                                             | —              | Passed to hidden file input                                                 |
| `disabled`       | `boolean`                                            | `false`        | Disables interactions                                                       |
| `testIdPrefix`   | `string`                                             | `'attachment'` | Prefix for `data-testid` values                                             |
| `variant`        | `'dropzone'` (dropzone branch)                       | —              | Omit for inline                                                             |

**Dropzone only:** `variant: 'dropzone'` plus optional **`helpText`**: `ReactNode`, **`onRemoveAll`**: `() => void`.

**Inline only:** `variant`, `helpText`, and `onRemoveAll` must **not** appear (TypeScript **`never`**).

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```typescript
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

```typescript
import { Attachment } from '@freshworks/dew-components';
```

## Examples

### Inline — empty default

```tsx
import type { ComponentProps } from 'react';
import { useState } from 'react';
import { Attachment } from '@freshworks/dew-components';

type AttachmentFile = ComponentProps<typeof Attachment>['files'][number];

export function InlineAttachmentEmpty() {
	const [files, setFiles] = useState<AttachmentFile[]>([]);

	return (
		<Attachment
			files={files}
			onFilesChange={(added) => setFiles((prev) => [...prev, ...added])}
			onRemove={(id) => setFiles((prev) => prev.filter((f) => f.id !== id))}
			multiple
			maxFileSize={41943040}
			accept='.pdf,.doc,.docx'
			name='attachment-inline'
		/>
	);
}
```

### Inline — loading and mixed row states

```tsx
import type { ComponentProps } from 'react';
import { useState } from 'react';
import { Attachment } from '@freshworks/dew-components';

type AttachmentFile = ComponentProps<typeof Attachment>['files'][number];

const INITIAL: AttachmentFile[] = [
	{
		id: 'inline-loading-file-1',
		name: 'Getting-started-guide.pdf',
		size: 1264128,
		state: 'loading',
	},
	{ id: 'inline-file-2', name: 'Employee-policy-v2.docx', size: 623104 },
];

export function InlineAttachmentLoading() {
	const [files, setFiles] = useState<AttachmentFile[]>(INITIAL);

	return (
		<Attachment
			files={files}
			onFilesChange={(added) => setFiles((prev) => [...prev, ...added])}
			onRemove={(id) => setFiles((prev) => prev.filter((f) => f.id !== id))}
			multiple
			maxFileSize={41943040}
			accept='.pdf,.doc,.docx'
			name='attachment-inline'
		/>
	);
}
```

### Dropzone — empty with help text

```tsx
import type { ComponentProps } from 'react';
import { useState } from 'react';
import { Attachment } from '@freshworks/dew-components';

type AttachmentFile = ComponentProps<typeof Attachment>['files'][number];

export function DropzoneEmpty() {
	const [files, setFiles] = useState<AttachmentFile[]>([]);

	return (
		<Attachment
			variant='dropzone'
			files={files}
			onFilesChange={(added) => setFiles((prev) => [...prev, ...added])}
			onRemove={(id) => setFiles((prev) => prev.filter((f) => f.id !== id))}
			onRemoveAll={() => setFiles([])}
			helpText='Accepted formats: PDF, DOC, DOCX, PNG, JPG'
			multiple
			maxFiles={5}
			maxFileSize={1242880}
			accept='.pdf,.doc,.docx,.png,.jpg,.jpeg'
			name='attachment-dropzone'
		/>
	);
}
```

### Dropzone — with files, no help text

```tsx
import type { ComponentProps } from 'react';
import { useState } from 'react';
import { Attachment } from '@freshworks/dew-components';

type AttachmentFile = ComponentProps<typeof Attachment>['files'][number];

const SAMPLE: AttachmentFile[] = [
	{ id: 'dropzone-file-1', name: 'Product-announcement-pitch-deck.pptx', size: 4593152 },
	{ id: 'dropzone-file-2', name: 'Hero-banner-image.png', size: 88064 },
];

export function DropzoneWithFiles() {
	const [files, setFiles] = useState<AttachmentFile[]>(SAMPLE);

	return (
		<Attachment
			variant='dropzone'
			files={files}
			onFilesChange={(added) => setFiles((prev) => [...prev, ...added])}
			onRemove={(id) => setFiles((prev) => prev.filter((f) => f.id !== id))}
			onRemoveAll={() => setFiles([])}
			multiple
			maxFiles={5}
			maxFileSize={1242880}
			accept='.pdf,.doc,.docx,.png,.jpg,.jpeg'
			name='attachment-dropzone'
		/>
	);
}
```

### Dropzone — loading row

```tsx
import type { ComponentProps } from 'react';
import { useState } from 'react';
import { Attachment } from '@freshworks/dew-components';

type AttachmentFile = ComponentProps<typeof Attachment>['files'][number];

const LOADING: AttachmentFile[] = [
	{
		id: 'dropzone-loading-file-1',
		name: 'Product-announcement-pitch-deck.pptx',
		size: 4593152,
		state: 'loading',
	},
	{ id: 'dropzone-file-2', name: 'Hero-banner-image.png', size: 88064 },
];

export function DropzoneLoading() {
	const [files, setFiles] = useState<AttachmentFile[]>(LOADING);

	return (
		<Attachment
			variant='dropzone'
			files={files}
			onFilesChange={(added) => setFiles((prev) => [...prev, ...added])}
			onRemove={(id) => setFiles((prev) => prev.filter((f) => f.id !== id))}
			onRemoveAll={() => setFiles([])}
			helpText='Accepted formats: PDF, DOC, DOCX, PNG, JPG'
			multiple
			maxFiles={5}
			maxFileSize={1242880}
			accept='.pdf,.doc,.docx,.png,.jpg,.jpeg'
			name='attachment-dropzone'
		/>
	);
}
```

### Reflecting validation errors in the list

```tsx
import type { ComponentProps } from 'react';
import { useState } from 'react';
import { Attachment } from '@freshworks/dew-components';

type AttachmentFile = ComponentProps<typeof Attachment>['files'][number];
type AttachmentError = Parameters<NonNullable<ComponentProps<typeof Attachment>['onError']>>[0];

function errorFileFromCallback(error: AttachmentError): AttachmentFile {
	return {
		id: `error-${error.file.name}-${error.file.size}-${error.file.lastModified}`,
		name: error.file.name,
		size: error.file.size,
		type: error.file.type,
		state: 'error',
		errorMessage: error.message,
	};
}

export function AttachmentWithInlineErrors() {
	const [files, setFiles] = useState<AttachmentFile[]>([]);

	return (
		<Attachment
			files={files}
			onFilesChange={(added) => setFiles((prev) => [...prev, ...added])}
			onRemove={(id) => setFiles((prev) => prev.filter((f) => f.id !== id))}
			onError={(error) =>
				setFiles((prev) => {
					const next = errorFileFromCallback(error);
					return [...prev.filter((f) => f.id !== next.id), next];
				})
			}
			multiple
			accept='.pdf'
			maxFileSize={1048576}
		/>
	);
}
```

## Usecases

1. **Ticket or form attachment (inline)** — `multiple`, `accept`, `maxFileSize`; optional `onError` only or also map failures into `state: 'error'` rows for inline alerts.
2. **Bulk document upload (dropzone)** — `variant="dropzone"`, `maxFiles`, `onRemoveAll`, rich `helpText` for formats; drag-and-drop behavior is covered by automated tests.
3. **Single-file replace** — `multiple={false}`: picker path passes only the first selected file to **`onFilesChange`**; consumer should **replace** `files` rather than append when you need a single slot.

**Additional:** custom **`validator`** (duplicates, name length), **`translationMap`** for locale, **`testIdPrefix`** for scoped E2E, **`onBlur`** for react-hook-form **`Controller`**, root **`className`** / **`id`** for layout.

## Advanced customization

- **Root DOM:** `forwardRef` exposes the outer **`div`**; extra **`HTMLAttributes<HTMLDivElement>`** (except `onChange` / `onBlur` / `onError` names reserved for Attachment API) merge onto that root.
- **File-type icons:** glyphs are chosen from file **`name`** and MIME **`type`** via built-in extension/MIME mapping—consumers do not pass icons; they pass `name` / `type` on **`IAttachmentFile`**.

## Test / DOM hooks

Stable **`data-testid`** pattern **`${testIdPrefix}-…`** (default prefix `attachment`): **`root`**, **`attach-action`**, **`inline-hint`**, **`dropzone-label`**, **`dropzone-hint`**, **`drop-hint`**, **`drop-to-upload`**, **`dropzone-container`**, **`dropzone-overlay-action`**, **`uploaded-count`**, **`remove-all`**, **`help-text`**, **`spinner-${file.id}`**, **`error-${file.id}`**.

Remove buttons are queried via **`data-attachment-remove="<fileId>"`** (`ATTACHMENT_REMOVE_DATA_ATTRIBUTE`).

Root **`data-dew="attachment"`**.

## Related

- **`HyperlinkButton`** / **`IconButton`** — internal trigger and remove controls.
- **`Spinner`** — loading state per row.
- **`Docs/spec.md`** — extended product/spec narrative (Figma, tokens); runtime behavior should still match this documentation.

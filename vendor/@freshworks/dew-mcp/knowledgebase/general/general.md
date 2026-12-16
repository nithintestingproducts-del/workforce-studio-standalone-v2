# Dew — general documentation

**What this is:** Install steps, CSS order, theme classes, informal-name → documentation-topic mapping, and MCP tool flow. For **props and examples** for a specific component, request that component by **name** (for example `Button`) via your editor’s Dew integration.

The sections **Documentation access** and **Resolving informal names** below explain how to map casual language (for example “dialog”) to the official documentation topic name (`Modal`). Teams can skim the synonym tables when a label does not match a package export name.

This topic (**`general`**) is what **`get_dew_general_docs`** loads for install, CSS, synonyms, and disambiguation.

## Install packages

### Registry and auth (`@freshworks` on GitHub Packages)

**Prerequisites:** Node.js **v18+**, and a **GitHub Personal Access Token** with **`read:packages`** scope to the `@freshworks` org.

Add a **`.npmrc`** at the project root (or use a **user-level** `.npmrc` for local dev):

```properties
@freshworks:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GIT_PERSONAL_TOKEN}
```

Set **`GIT_PERSONAL_TOKEN`** to that PAT in your shell or CI secrets (example: `export GIT_PERSONAL_TOKEN=<your_pat>`). **Do not** commit tokens or a `.npmrc` that embeds a raw secret.

### Packages

**Version tags:** For documentation and APIs aligned with **Dew 3.0**, install **`@freshworks/dew-components` at `@beta`**. Install **`@freshworks/dew-styles` at `@latest`** so token CSS matches the current published tokens (add **`@freshworks/dew-styles@latest`** explicitly when you want that guarantee; it may still arrive transitively via components—ensure your lockfile matches what your team intends).

1. **`@freshworks/dew-components@beta`** — install with your package manager, for example:

   ```sh
   npm install @freshworks/dew-components@beta
   ```

   or

   ```sh
   pnpm add @freshworks/dew-components@beta
   ```

   or

   ```sh
   yarn add @freshworks/dew-components@beta
   ```

2. **`@freshworks/dew-styles@latest`** — use **`@latest`** when depending on **`dew-styles` directly**. It is often installed **transitively** with **`@freshworks/dew-components`**. Add **`@freshworks/dew-styles@latest`** explicitly when it is missing from **`package.json`** / the lockfile / **`node_modules`**, after pruning deps, or in a minimal shell where you want current tokens.

## Load CSS (once at app shell)

Order matters: **tokens first**, then **component reset**, then **component library**.

**Shell, not a leaf route:** Put these imports in the module that is the **real shell** around Dew—wherever the app boots global styles—not in an isolated route or widget entry. Examples: Next.js App Router **`app/layout.tsx`** (or Pages **`pages/_app`**), Remix **root**, Angular **bootstrap** shell, **module federation remote/host entry** your platform documents. Duplicating imports in nested routes defeats “once at app shell.”

### Design tokens (`@freshworks/dew-styles`)

**Do not add** duplicate token CSS if your shell already loads it, for example:

- Bundler **`import`** lines from **`@freshworks/dew-styles`** (or a shared layout / micro-frontend host that registers them), **or**
- A global **`<link href="…">`** (CDN or asset server) that serves the **same Dew token CSS** your platform uses—often **`colors`**, **`numbers`**, and **`fonts`** (or an equivalent combined bundle).

If tokens are **already** loaded one of those ways, continue with component CSS below only.

If tokens are **not** loaded yet, add these **once** at application entry (same module that boots the shell), **in this order**:

```tsx
import '@freshworks/dew-styles/colors.css';
import '@freshworks/dew-styles/numbers.css';
import '@freshworks/dew-styles/fonts.css';
```

Do **not** put `dist/` in import paths; package **`exports`** resolves paths under each package root.

### Dew components (`@freshworks/dew-components`)

Import reset and library CSS **once**, unless your shell already imports these same files elsewhere:

```tsx
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

### Examples by setup

Pick **one** row that matches how your shell already loads CSS. **Never** import or `<link>` the same layer twice (tokens twice, or reset/lib twice).

**Partial / mismatched layers:** Rows below assume Dew tokens as the **full set** (`colors` → `numbers` → `fonts`) and components as **`dew-cmp-reset.css`** + **`dew-cmp-lib.css`**. If the host loads **only some** token files—or **only reset or only lib**—do **not** treat that as “already loaded.” **Greenfield applies to what’s missing only:** add whatever token or component CSS is absent, **once** and **without** duplicating files the host already serves—or **align with platform owners** so the shell delivers a complete, non-duplicated set.

| Situation                                                                                                                                                 | Add at app entry                                                                                                                                                               |
| --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Greenfield** — nothing Dew-related loaded yet                                                                                                           | Full stack: **tokens** (`colors` → `numbers` → `fonts`) **then** **reset** + **lib** (see below).                                                                              |
| **Tokens already loaded** — host app, layout, or MFE parent already imports **`dew-styles`** `colors` / `numbers` / `fonts` (or equivalent global bundle) | **Only** component CSS — **`dew-cmp-reset.css`** and **`dew-cmp-lib.css`** — unless those two files are already imported elsewhere.                                            |
| **Tokens only via CDN / HTML** — `<link>` (or similar) already serves Dew token CSS; **no** bundler imports for tokens                                    | **Do not** add duplicate token **`import`** lines from **`@freshworks/dew-styles`** in JS. Add **only** **`dew-cmp-reset.css`** + **`dew-cmp-lib.css`** if not already loaded. |
| **Component CSS already loaded** — shell already imports **`dew-cmp-reset.css`** and **`dew-cmp-lib.css`**                                                | **No** extra Dew CSS imports; ensure theme class (below) still applies.                                                                                                        |
| **Everything already present** — tokens + reset + lib all supplied by host                                                                                | **No** new Dew CSS; ensure **`dew-light-theme`** / **`dew-dark-theme`** / **`dew-system-theme`** on an ancestor.                                                               |

**Greenfield** (tokens via npm + component CSS — full stack):

```tsx
import '@freshworks/dew-styles/colors.css';
import '@freshworks/dew-styles/numbers.css';
import '@freshworks/dew-styles/fonts.css';
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

**Tokens already covered** — add **only** Dew component CSS (when reset/lib are not already imported):

```tsx
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

### CSS import checklist (consumer repository)

**`get_dew_general_docs`** (topic **`general`**) describes _which layer to add_ via the examples table—it does **not** inspect your repository. **Before you apply a row**, search the **consumer app** (and any shared shell or HTML entry) as below, then pick **one** table row:

1. **Tokens already present via npm/bundler?** Search for: `dew-styles`, `@freshworks/dew-styles`, and imports of `colors.css` / `numbers.css` / `fonts.css` tied to Dew.
2. **Tokens already present via CDN or static HTML?** Search `index.html`, layout templates, and server-rendered shells for `<link …>` (or preload) URLs that clearly load Dew **token** CSS (same files or an org-published equivalent bundle)—not guesses; if unsure, prefer asking the human where global CSS is injected.
3. **Component CSS already present?** Search for `dew-cmp-reset.css`, `dew-cmp-lib.css`, `@freshworks/dew-components/assets`, and duplicated paths.
4. **Choose the row** that matches findings. **Do not** stack token imports **and** a `<link>` for the same tokens, or double-up reset/lib.
5. **If searches show none of the above** and the shell is Dew-only greenfield → **Greenfield** (full token + reset + lib stack) is appropriate.

Skipping this checklist often leads to duplicate token or component CSS in hosts that already load those layers—a **duplicate layer** problem this topic is meant to prevent.

## Theme classes (required)

Apply **one** Dew theme class on an **ancestor** of your Dew UI — commonly `<html>` or the app root wrapper. Token variables and component styles assume this; without it, pieces look unstyled or wrong.

| Class              | Purpose             |
| ------------------ | ------------------- |
| `dew-light-theme`  | Light               |
| `dew-dark-theme`   | Dark                |
| `dew-system-theme` | Match OS preference |

## Documentation access (editor integrations)

These identifiers are what Dew editor integrations and MCP tools use to fetch topics. **Human readers** normally open docs through the UI; programmatic callers follow the **Resolving informal names** flow below.

| Action                   | Purpose                                                                                           |
| ------------------------ | ------------------------------------------------------------------------------------------------- |
| `get_dew_general_list`   | Lists general documentation topics (typically **`general`** only)                                 |
| `get_dew_general_docs`   | Fetches a general topic — use **`general`** first for install/CSS/synonyms                        |
| `get_dew_component_list` | Lists official **component documentation names** (what to pass to the component-docs fetch)       |
| `get_dew_component_docs` | Fetches documentation for those names only (e.g. `Button`, `Modal`) — must match the list exactly |

## Resolving informal names (programmatic fetch)

`get_dew_component_docs` does **not** accept synonyms automatically. Suggested flow:

1. **`get_dew_general_docs`** with topic **`general`** — synonym tables in this file map informal language to the **official documentation name**.
2. **`get_dew_component_list`** — confirm that name exists.
3. **`get_dew_component_docs`** — pass only those names (e.g. `Modal`, `SliderPanel`).

### Single source of truth (consumer mapping)

Informal / Figma / HTML → **documentation name** mapping lives in **this file** (topic **`general`**) only—there is no separate `component-aliases.json` or second synonym manifest.

| Concern                                          | Where                                                                                                                  |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| Informal / Figma / HTML → **documentation name** | **Conceptual mapping**, **Synonym tokens**, **HTML-ish tags** (below)                                                  |
| **Documentation name** → topic payload           | Same stem as the name: **`components/<Name>.md`** in this MCP knowledge base (what **`get_dew_component_docs`** loads) |

## Conceptual mapping — informal language → Dew export + documentation name

The **documentation name** is what you pass to `get_dew_component_docs` (same as the doc filename without `.md`). **Export** is what you `import` from `@freshworks/dew-components`.

### Button family (read this if you asked for DropdownButton, SplitButton, …)

**TextButton**, **IconButton**, **DropdownButton**, **SplitButton**, and **HyperlinkButton** are different **exports**, but Dew keeps **one** documentation topic for all of them: **`Button`**. If you looked for “DropdownButton” and did not find its own page, open **`Button`**—the guide includes sections for every variant.

| Informal / external language                                                             | Dew export(s) (typical)                                                        | Documentation name   |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | -------------------- |
| Dialog, modal, dialog box, alert dialog (overlay)                                        | `Modal`, `useModalState`                                                       | `Modal`              |
| Drawer, side panel, slide-over, off-canvas (overlay panel)                               | `SliderPanel`, `Slider`, `useSliderPanelContext`                               | `SliderPanel`        |
| Button (generic)                                                                         | `TextButton`, `IconButton`, `SplitButton`, `DropdownButton`, `HyperlinkButton` | `Button`             |
| Link styled as button                                                                    | `HyperlinkButton`                                                              | `Button`             |
| Radio, radio group, radio buttons                                                        | `RadioGroup`                                                                   | `RadioGroup`         |
| Checkbox, checkbox group                                                                 | `Checkbox`, `CheckboxGroup`                                                    | `Checkbox`           |
| Toggle, switch                                                                           | `Toggle`                                                                       | `Toggle`             |
| Select, dropdown (bound value), combobox, multiselect, searchable list, “pick from list” | `Select`, `SELECT_SEARCH_PLACEMENT`                                            | `Select`             |
| Menu, action menu, dropdown menu (commands), context menu                                | `Menu`, `isMenuGroup`                                                          | `Menu`               |
| Single-line text control (simple)                                                        | `TextField`                                                                    | `TextField`          |
| Multi-line text                                                                          | `TextAreaField`                                                                | `TextAreaField`      |
| Password control                                                                         | `PasswordInputField`                                                           | `PasswordInputField` |
| Labeled field, helper text, error slot (compound field)                                  | `InputField`                                                                   | `InputField`         |
| Search field, search bar                                                                 | `Search`                                                                       | `Search`             |
| Tooltip                                                                                  | `Tooltip`                                                                      | `Tooltip`            |
| Popover                                                                                  | `Popover`                                                                      | `Popover`            |
| Data table, grid                                                                         | `Table`, `useTableTranslations`                                                | `Table`              |
| Column visibility / column settings (table)                                              | `ColumnCustomizer`                                                             | `ColumnCustomizer`   |
| Pagination                                                                               | `Pagination`, `PageNavigation`                                                 | `Pagination`         |
| Toast, snackbar, notification stack                                                      | `ToastMessage`, `useToast`, `ToastMessagesProvider`                            | `ToastMessage`       |
| Spinner, progress, shimmer / skeleton                                                    | `Spinner`, `ProgressLoader`, `Shimmer`                                         | `Loaders`            |
| Tabs (segmented, button, vertical, horizontal)                                           | `SegmentedTabs`, `ButtonTabs`, `VerticalTabs`, `HorizontalTabs`                | `Tabs`               |
| Date / time picking                                                                      | `DatePicker`, `DateRangePicker`, `TimePicker`, `DateTimeMenu`                  | `DateTimePicker`     |
| Icon                                                                                     | `Icon`, `ICON_NAMES`, …                                                        | `Icon`               |
| Badge                                                                                    | `Badge`                                                                        | `Badge`              |
| Tag                                                                                      | `Tag`                                                                          | `Tag`                |
| Chip, pill                                                                               | `Chip`                                                                         | `Chip`               |
| Avatar                                                                                   | `Avatar`, `AvatarGroup`                                                        | `Avatar`             |
| Banner                                                                                   | `Banner`                                                                       | `Banner`             |
| Breadcrumb                                                                               | `Breadcrumb`                                                                   | `Breadcrumb`         |
| Top nav, app header                                                                      | `TopNavigation`                                                                | `TopNavigation`      |
| Inline validation / hint row                                                             | `InlineMessage`                                                                | `InlineMessage`      |
| Card                                                                                     | `Card`                                                                         | `Card`               |
| Accordion, collapsible sections                                                          | `Accordion`, `AccordionItem`, …                                                | `Accordion`          |
| Wizard, stepper (multi-step flow)                                                        | `Wizard`                                                                       | `Wizard`             |
| Attachment, file upload, dropzone                                                        | `Attachment`                                                                   | `Attachment`         |
| Tailwind preset / DS theme config                                                        | `DewTheme` (default export)                                                    | `DewTheme`           |

### Disambiguation (common mistakes)

- **“Dropdown”:** Can mean **(a)** a **form** control that holds the current value → use **Select** documentation; **(b)** a **button** that opens a list of **actions** (toolbar, overflow, row actions) → **`DropdownButton`** / **`SplitButton`** live in the **Button** documentation, or compose **`Menu`** if you need a fully custom trigger.
- **Menu vs Select:** **Select** = form control with a **current value**. **Menu** = list of **actions** or choices that don’t replace a single “selected value” model.
- **Slider:** In Dew, **`Slider`** in the API names refers to the **slide-over panel** (`SliderPanel` doc), not a numeric range slider.
- **Input vs TextField vs InputField:** **`TextField`** = bare input. **`InputField`** = label/helper/error **composition**. **`Input`** in HTML maps to **`TextField`** unless the spec is explicitly the compound pattern.

## Synonym tokens → documentation name (quick lookup)

Use when the design or codebase uses **PascalCase component-style** names or legacy labels. When in doubt, confirm the name with **`get_dew_component_list`** before calling **`get_dew_component_docs`**.

| Token / synonym                                                                                         | Documentation name                                                                  |
| ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `DropdownButton`, `SplitButton`, `TextButton`, `IconButton`, `HyperlinkButton` (variant by export name) | `Button`                                                                            |
| `Dialog`, `ModalDialog`, `AlertDialog`                                                                  | `Modal`                                                                             |
| `Drawer`, `SideDrawer`, `SidePanel`, `SlideOver`, `OffCanvas`                                           | `SliderPanel`                                                                       |
| `Slider` (panel; not range)                                                                             | `SliderPanel`                                                                       |
| `Radio`, `RadioButton`, `RadioButtonGroup`                                                              | `RadioGroup`                                                                        |
| `TextInput`, `PlainInput`, `SingleLineInput`                                                            | `TextField`                                                                         |
| `Input` (generic single-line; not compound)                                                             | `TextField`                                                                         |
| `TextArea`, `MultilineInput`, `textarea`                                                                | `TextAreaField`                                                                     |
| `PasswordField`, `Password` (input)                                                                     | `PasswordInputField`                                                                |
| `InputGroup`, `FormField`, `LabeledField`, `Field` (compound)                                           | `InputField`                                                                        |
| `Autocomplete`, `AutoComplete`, `Combobox`, `Typeahead`, `MultiSelect`, `Dropdown` (form)               | `Select`                                                                            |
| `DropdownMenu`, `ActionMenu`, `ContextMenu`, `OverflowMenu`                                             | `Menu`                                                                              |
| `DataGrid`, `Grid` (data)                                                                               | `Table`                                                                             |
| `Snackbar`, `Notification`, `Toaster`                                                                   | `ToastMessage`                                                                      |
| `Spinner`, `LoadingSpinner`, `Loader`                                                                   | `Loaders`                                                                           |
| `ProgressBar`, `ProgressIndicator`                                                                      | `Loaders`                                                                           |
| `Skeleton`, `ShimmerPlaceholder`                                                                        | `Loaders`                                                                           |
| `SegmentedControl` (tabs-like)                                                                          | `Tabs`                                                                              |
| `Stepper` (wizard)                                                                                      | `Wizard`                                                                            |
| `FileUpload`, `FileInput`, `Dropzone`                                                                   | `Attachment`                                                                        |
| `Dropdown` (toolbar / overflow / row actions; not a form value), `OverflowDropdown`                     | `Button` (see **`DropdownButton`**, **`SplitButton`** exports in **`Button`** docs) |
| `Action menu`, `overflow menu` (commands; custom trigger)                                               | `Menu` (often paired with **`Button`** / **`DropdownButton`**)                      |

### HTML-ish tags (mental model)

| HTML / habit              | Prefer Dew documentation     |
| ------------------------- | ---------------------------- |
| `<button>`                | `Button`                     |
| `<a>` as button           | `Button` (`HyperlinkButton`) |
| `<input type="text">`     | `TextField`                  |
| `<textarea>`              | `TextAreaField`              |
| `<input type="password">` | `PasswordInputField`         |
| `<input type="checkbox">` | `Checkbox`                   |
| `<input type="radio">`    | `RadioGroup`                 |
| `<select>`                | `Select`                     |
| `<table>` (rich DS table) | `Table`                      |

## Live documentation hub

Public Dew site (component catalog and interactive examples): **http://dew.freshworkscorp.com/dew-3.0/**.
**registry/auth** for installs is summarized under **Install packages** above

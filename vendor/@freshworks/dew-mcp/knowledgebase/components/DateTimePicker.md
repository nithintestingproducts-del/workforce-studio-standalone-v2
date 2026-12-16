# DateTimePicker

## Component name

- **Documentation topic:** **`DateTimePicker`** — informal date/time phrasing maps here; shared CSS and setup notes live under **general** documentation. Use **`DateTimePicker`** as the exact topic identifier when opening this component family in Dew.
- **Package (root barrel):** **`DatePicker`**, **`DateRangePicker`**, **`TimePicker`**, **`DateTimeMenu`** and the **types** listed under **Setup** (`IDatePickerProps`, **`IDateRange`**, **`DateFormat`**, …). **`DATE_FORMATS`**, **`TimeZones`**, **`CALENDAR_MODE`**, **`TIME_PERIOD`**, **`IDateTimePickerBaseProps`**, and **`useDatePicker` / `useDateRangePicker` / `useDateTimeMenu`** are defined in the DateTimePicker module but are **not** re-exported from **`@freshworks/dew-components`** today—use literals / **`TimeZoneType`** / **`DateFormat`** from typings, or extend the barrel in the library if you need named constants in app code.

## Description

This family covers **localized date**, **range**, **time**, and **preset-rich date-time** entry for forms and filters. **`DatePicker`** combines a text field, optional **day tabs** (yesterday / today / tomorrow shortcuts), optional **time** (inline in the calendar or beside the field), **min/max/disabled dates**, **`showActions`** (pending selection until Cancel/Done), and **`timezone`**‑aware formatting. **`DateRangePicker`** supports **one or two** month panels, optional **range + time**, and **`minDate`** / **`maxDate`** / **`disabledDates`** like **`DatePicker`** (the range props type has no **`minTime`** / **`maxTime`** / **`renderTimeInline`**). **`TimePicker`** offers **`combined`** (dropdown **`TimeDropdown`**) or **`segmented`** spinners. **`DateTimeMenu`** is a preset-first flow (default presets from **`getDefaultPresets`**) plus calendar + inline time customization.

Consumers pick one component plus **`value`/`onChange`**, **`translations`**, and optional **`timezone`**. **`TimeZoneType`** is the union of **IANA strings** stored as **values** in the internal **`TimeZones`** map (pass values such as **`'America/New_York'`** or **`'Etc/UTC'`**, not the long label keys). When **`timezone`** is omitted, behavior uses the **browser local** zone.

## Design & content guidelines

_No `DesignAndContentGuidelines.mdx` found; guidelines section omitted._ Follow **`DateFormat`** literals (same strings as **`DATE_FORMATS`** in source) and default display strings (**`DEFAULT_DATE_DISPLAY_FORMAT`** / **`DEFAULT_DATE_TIME_DISPLAY_FORMAT`** in typings). Use **`IDate*` translation keys** for copy. Prefer **Examples** and **Usecases** below; use installed **`@freshworks/dew-components`** typings for anything not shown here. **`getDefaultPresets`** powers **`DateTimeMenu`** defaults internally—it is **not** on the public barrel.

Implementers should:

- Pass **`translations.label`**, placeholders, **`cancelLabel`/`doneLabel`** when **`showActions`**, **`timePlaceholder`** when **`showTime`** exposes external **`TimeDropdown`**, and **`timeSelectorAriaLabels` / `calendarNavigationAriaLabels`** for SR clarity.
- Use **`timezone`** whenever “today”, presets, tab shortcuts, or wall-clock segments must honor a tenant TZ while **`onChange`** still delivers normal JavaScript **`Date`** objects (single instant; wall-clock labels depend on **`timezone`** / locale).
- Set **`locale`** (**`Locale`** from **`react-day-picker`**, extending **`date-fns`** locale objects) alongside **`rtl`** for RTL layouts and translated month/day labels.

## TypeScript Types

Public **props and types** for **`DatePicker`**, **`DateRangePicker`**, **`TimePicker`**, and **`DateTimeMenu`**. Internal-only implementation types (e.g. **`ITimeDropdownProps`**) are omitted.

### Shared: `IDateTimePickerBaseProps`

| Prop                                                  | Type                             | Notes                                                                                                                                                                                                                                        |
| ----------------------------------------------------- | -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `className` / `style`                                 | optional                         | Root wrapper                                                                                                                                                                                                                                 |
| `id`                                                  | optional                         | Root id                                                                                                                                                                                                                                      |
| `disabled` / `error` / `required` / `readOnly`        | optional                         | Input / trigger affordances (not every subcomponent uses **all**)                                                                                                                                                                            |
| `timezone`                                            | `TimeZoneType` optional          | **IANA** zone string (union of **values** of the internal **`TimeZones`** map, e.g. **`'Asia/Tokyo'`**); omit for browser local                                                                                                              |
| `portalTarget`                                        | `HTMLElement \| null` optional   | Popover / dropdown portal target                                                                                                                                                                                                             |
| `positionStrategy`                                    | `'absolute' \| 'fixed'` optional | Floating layer strategy for **`DatePicker`**, **`DateRangePicker`**, and **`DateTimeMenu`** (**`Popover`**). Not wired on **`TimePicker`**.                                                                                                  |
| `defaultOpen`                                         | `boolean` optional               | Initial open state for those popovers and for **`TimePicker`** **`combined`** (**`Select`**); not used for **`segmented`**.                                                                                                                  |
| `rtl`                                                 | `boolean` optional               | RTL layout + placement flips where implemented                                                                                                                                                                                               |
| `testId`                                              | `string` optional                | Suffixes on children, e.g. **`-panel`**, **`-calendar`**, **`-time`**, **`-footer`**, **`-day-tabs`** (**`DatePicker`** / **`DateRangePicker`**); **`DateTimeMenu`**: **`-split-panel`**, **`-header`**, etc.; **`TimePicker`**: **`-time`** |
| `aria-label` / `aria-labelledby` / `aria-describedby` | optional                         | Forwarded to triggers / roots                                                                                                                                                                                                                |

### `DateFormat` (type export)

Literal union: **`'MM-DD-YYYY' | 'DD-MM-YYYY' | 'YYYY-MM-DD'`** — same values as **`DATE_FORMATS`** in source. Use these string literals in app code (the **`DATE_FORMATS`** object is **not** on the root barrel).

### `IDatePickerProps` (extends base)

| Prop                                    | Default / notes                                                                       |
| --------------------------------------- | ------------------------------------------------------------------------------------- |
| `value` / `onChange` / `defaultValue`   | Single **`Date \| undefined`**                                                        |
| `dateFormat`                            | Parser mask; default in implementation aligns with **`'DD-MM-YYYY'`**                 |
| `displayFormat`                         | Shown string (default **`DEFAULT_DATE_DISPLAY_FORMAT`**, e.g. **`EEE, dd MMM yyyy`**) |
| `translations`                          | **`IDatePickerTranslations`**                                                         |
| `minDate` / `maxDate` / `disabledDates` | Constraint calendar + typing                                                          |
| `showActions`                           | **`false`** — pending value while open when **`true`**                                |
| `dayTabs`                               | **`false`** — **`'full' \| 'today-only'`** or hide                                    |
| `showTime`                              | **`false`** — external dropdown unless **`renderTimeInline`**                         |
| `isTwelveHourFormat`                    | **`true`**                                                                            |
| `minuteStep`                            | **`1`**                                                                               |
| `minTime` / `maxTime`                   | **`'HH:mm'`** strings when time enabled                                               |
| `renderTimeInline`                      | **`false`** — time inside **`CalendarPanel`**                                         |
| `weekStartsOn`                          | **`0`** (Sunday) — **`WeekDay`** 0–6                                                  |
| `locale`                                | **`react-day-picker`** **`Locale`** (extends **`date-fns`** locale)                   |

**`IDatePickerTranslations`:** `label`, `hintText`, `placeholder`, `cancelLabel`, `doneLabel`, `yesterday`, `today`, `tomorrow`, `quickSelectionLabel`, `timePlaceholder`, `timeSelectorAriaLabels`, `calendarNavigationAriaLabels`.

### `IDateRangePickerProps` (extends base)

| Prop                                                         | Default / notes                                                                                                              |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| `value` / `onChange` / `defaultValue`                        | **`IDateRange`** `{ from: Date \| undefined; to: Date \| undefined }` (both keys always present)                             |
| `dateFormat`, `displayFormat`, `translations`                | **`IDateRangePickerTranslations`** (no **`yesterday` / `today` / `tomorrow`** keys—range variant)                            |
| `showTime`                                                   | **`false`**                                                                                                                  |
| `numberOfMonths`                                             | **`2`** — **`1 \| 2`**                                                                                                       |
| `showActions`                                                | **`false`**                                                                                                                  |
| `minDate` / `maxDate` / `disabledDates`                      | Same as **`DatePicker`**                                                                                                     |
| `isTwelveHourFormat`, `minuteStep`, `weekStartsOn`, `locale` | Same intent as **`DatePicker`** (**`IDateRangePickerProps`** has no **`minTime`**, **`maxTime`**, or **`renderTimeInline`**) |

### `ITimePickerProps` (extends base)

| Prop                                  | Default / notes                                                                  |
| ------------------------------------- | -------------------------------------------------------------------------------- |
| `value` / `onChange` / `defaultValue` | **`Date \| string \| undefined`**                                                |
| `variant`                             | **`'combined'`** or **`'segmented'`** (**`TimePickerVariant`**)                  |
| `isTwelveHourFormat`                  | **`true`**                                                                       |
| `minuteStep`                          | **`1`**                                                                          |
| `minTime` / `maxTime`                 | For **`combined`** dropdown                                                      |
| `translations`                        | **`ITimePickerTranslations`** (`label`, `placeholder`, `timeSelectorAriaLabels`) |

### `IDateTimeMenuProps` (extends base)

| Prop                                                                               | Default / notes                                                                                                                                                                                                                                                                                                              |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value` / `onChange` / `defaultValue`                                              | Single **`Date \| undefined`** (same controllable pattern as **`DatePicker`**)                                                                                                                                                                                                                                               |
| `presets`                                                                          | Optional; when omitted, defaults come from internal **`getDefaultPresets`** (not exported from barrel)                                                                                                                                                                                                                       |
| `translations`                                                                     | **`IDateTimeMenuTranslations`** — includes **`label`**, **`pickDateTimeLabel`**, **`dateLabel`**, **`timeLabel`**, **`selectTimeLabel`**, **`calendarNavigationAriaLabels`**                                                                                                                                                 |
| `dateTimeFormat`                                                                   | Optional **date-fns** pattern for the **closed** trigger label when **`value`** is set; resolved via the internal **`formatDateTimeForDisplay`** helper using **`DEFAULT_DATE_DISPLAY_FORMAT`** (**`EEE, dd MMM yyyy`**) when omitted — not the same default as **`displayFormat`** (helper is **not** on the public barrel) |
| `dateFormat`                                                                       | Declared as **`DateFormat`** on **`IDateTimeMenuProps`** but **not read** by **`DateTimeMenu`**                                                                                                                                                                                                                              |
| `displayFormat`                                                                    | Default **`DEFAULT_DATE_TIME_DISPLAY_FORMAT`** (**`'d MMM, yyyy'`** — narrow **`DateTimeDisplayFormat`** in typings); passed to **`DateTimeHeader`** for the **open** panel date string, not the closed trigger                                                                                                              |
| `datePlaceholder`                                                                  | Optional placeholder for the **header** read-only date input (**`DateTimeHeader`**); implementation uses **`datePlaceholder ?? displayFormat`** as the input placeholder. When **`value`** is unset, the **closed** trigger label is still the fixed **`Select date`** string from **`DateTimeMenu`** (not this prop)        |
| `isTwelveHourFormat`, `minuteStep`, `minDate`, `maxDate`, `weekStartsOn`, `locale` | As in **`DatePicker`** (no **`showTime`** / **`renderTimeInline`** / **`dayTabs`** on **`DateTimeMenu`**—preset + calendar flow only)                                                                                                                                                                                        |

**`IDateTimeMenuTranslations`:** `label`, `pickDateTimeLabel`, `dateLabel`, `timeLabel`, `selectTimeLabel`, `calendarNavigationAriaLabels`.

### Supporting types

- **`IDateRange`**, **`IDateTimePreset`**, **`DayTabMode`**, **`TimePickerVariant`**, **`TimeZoneType`**, plus the translation interfaces above. **`weekStartsOn`** uses **`WeekDay`** (**`0`–`6`**) in typings; **`WeekDay`** is **not** a separate named export from the root barrel—use numeric literals.
- Nested shapes **`ITimeSelectorAriaLabels`**, **`ICalendarNavigationAriaLabels`** appear on translation objects; they are **not** separate named exports from the root barrel.
- **`IDateTimePickerBaseProps`** documents shared fields; it is **not** exported from **`@freshworks/dew-components`** root—use per-component **`IDatePickerProps`** / … or intersect types locally if needed.

**Constants:** **`CALENDAR_MODE`**, **`TIME_PERIOD`**, **`DATE_FORMATS`**, **`TimeZones`** live in **`DateTimePicker.types.ts`** but are **not** on the root package barrel—prefer **string literals** and **`DateFormat` / `TimeZoneType`** from typings. Type aliases **`CalendarMode`** and **`TimePeriod`** sit alongside those values in source but are likewise **not** re-exported from **`@freshworks/dew-components`** root. Do **not** deep-import internal paths from **`packages/dew-components/src/...`** in consumer apps.

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```typescript
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

```typescript
import { DatePicker, DateRangePicker, TimePicker, DateTimeMenu } from '@freshworks/dew-components';
import type {
	IDatePickerProps,
	IDateRangePickerProps,
	ITimePickerProps,
	IDateTimeMenuProps,
	IDateRange,
	IDateTimePreset,
	DateFormat,
	DayTabMode,
	TimePickerVariant,
	TimeZoneType,
	IDatePickerTranslations,
	IDateRangePickerTranslations,
	ITimePickerTranslations,
	IDateTimeMenuTranslations,
} from '@freshworks/dew-components';
```

## Examples

### DatePicker — default, constraints, actions, day tabs

```tsx
import { useState } from 'react';
import { DatePicker } from '@freshworks/dew-components';
import type { DateFormat } from '@freshworks/dew-components';

const DF: DateFormat = 'DD-MM-YYYY';

export function DueDateField() {
	const [date, setDate] = useState<Date | undefined>();

	return (
		<DatePicker
			value={date}
			onChange={setDate}
			translations={{ label: 'Due date', hintText: 'Team timezone applies' }}
			dateFormat={DF}
			minDate={new Date(2026, 0, 1)}
			maxDate={new Date(2026, 11, 31)}
			disabledDates={[new Date(2026, 2, 20)]}
		/>
	);
}

export function DatePickerWithActionsAndTabs() {
	const [date, setDate] = useState<Date | undefined>();
	return (
		<DatePicker
			value={date}
			onChange={setDate}
			dayTabs='full'
			showActions
			translations={{ label: 'Start date' }}
		/>
	);
}
```

### DatePicker — time beside field vs inline with actions

```tsx
import { DatePicker } from '@freshworks/dew-components';

export function AppointmentDateTimeExternalTime() {
	return (
		<DatePicker
			showTime
			minuteStep={15}
			minTime='09:00'
			maxTime='17:00'
			translations={{ label: 'Start', timePlaceholder: 'HH:MM' }}
		/>
	);
}

export function AppointmentInlineTime() {
	return <DatePicker showTime renderTimeInline showActions translations={{ label: 'Start' }} />;
}
```

### DateRangePicker — two months, time + actions

```tsx
import { useState } from 'react';
import { DateRangePicker } from '@freshworks/dew-components';
import type { IDateRange } from '@freshworks/dew-components';

export function ReportingRange() {
	const [range, setRange] = useState<IDateRange | undefined>();

	return (
		<DateRangePicker
			value={range}
			onChange={setRange}
			numberOfMonths={2}
			showTime
			showActions
			minuteStep={15}
			translations={{ label: 'Date range' }}
		/>
	);
}
```

### TimePicker — combined vs segmented

```tsx
import { TimePicker } from '@freshworks/dew-components';

export function CombinedTime() {
	return (
		<TimePicker variant='combined' minuteStep={15} translations={{ label: 'Reminder time' }} />
	);
}

export function SegmentedOfficeHours() {
	return (
		<TimePicker
			variant='segmented'
			isTwelveHourFormat={false}
			minuteStep={30}
			minTime='09:00'
			maxTime='17:00'
			translations={{ label: 'Office hours' }}
		/>
	);
}
```

### DateTimeMenu — presets + custom pick

```tsx
import { useState } from 'react';
import { DateTimeMenu } from '@freshworks/dew-components';

export function SLAResolveBy() {
	const [dt, setDt] = useState<Date | undefined>();
	return (
		<DateTimeMenu
			value={dt}
			onChange={setDt}
			translations={{ label: 'Resolve by', pickDateTimeLabel: 'Custom' }}
			minuteStep={30}
		/>
	);
}
```

### RTL + locale

```tsx
import { DatePicker } from '@freshworks/dew-components';
import { arSA } from 'date-fns/locale/ar-SA';

export function RtlDatePicker() {
	return (
		<DatePicker
			rtl
			locale={arSA}
			dateFormat='DD-MM-YYYY'
			translations={{ label: 'تاريخ البدء', hintText: 'هذا نص تلميح' }}
		/>
	);
}
```

## Usecases

1. **Forms with timezone-aware deadlines** — Pair **`timezone`** (**`TimeZoneType`**) with **`showTime`**; persist **`Date`** instances from **`onChange`** (single instants; formatting uses **`timezone`**).
2. **Booking / SLA windows** — **`DateRangePicker`** + **`showTime`** + **`showActions`** prevents accidental commits while dragging range.
3. **Shortcut-heavy filters** — **`DatePicker`** **`dayTabs="full"`** or **`today-only`** for relative-day jumps.

**Additional scenarios:** single-month **`DateRangePicker`** (**`numberOfMonths={1}`**), **`DatePicker`** **`defaultOpen`** for embedded help, **`readOnly`** / **`disabled`** states, **`testId`** for E2E, **`positionStrategy: 'fixed'`** on **`DatePicker`** / **`DateRangePicker`** / **`DateTimeMenu`** when **`overflow: hidden`** ancestors would clip **`absolute`** positioning (layout-dependent).

## Implementation notes (consumer-relevant)

- **`DatePicker` / `DateRangePicker` / `DateTimeMenu`** wrap **`Popover`** with **`modal`**; Escape/outside-close behavior is implemented **inside** those components (not via hooks you import from **`@freshworks/dew-components`**).
- **`PortalTargetProvider`** scopes nested dropdown portaling to measured content inside **`DatePicker`**, **`DateRangePicker`**, and **`DateTimeMenu`** popovers, and wraps **`TimePicker`** only when **`variant='segmented'`**; **`TimePicker`** **`combined`** forwards **`portalTarget`** to **`TimeDropdown`** instead. Provide **`portalTarget`** when layering inside other overlays.
- **`DatePicker`** width classes depend on **`showTime && !renderTimeInline`** (wider wrapper for **`TimeDropdown`**).

## Related

- **`Popover`**, **`InputField`** — see **general** documentation for conceptual mapping of date/time picking.

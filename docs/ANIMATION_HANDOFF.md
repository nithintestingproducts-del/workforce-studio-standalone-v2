# Handing over an animation or interaction

Send **one HTML file**. The CSS and the JavaScript go inside it (a `<style>` block and a `<script>` block), so it opens by double-clicking and nothing else is needed. If it uses images or SVG files, put them in a folder next to it and keep the paths relative.

That one file is enough for me to rebuild it in the Studio (React, TypeScript and Dew). The notes below only make that faster and the result closer to what you built.

## 1. Make it self-contained

- One file, `name.html`, with the styles and the script inside it.
- No build step, no npm packages. If you used a library from a CDN (GSAP, Lottie, anime.js, Framer Motion), keep the `<script src>` tag and tell me which one.
- Inline small SVGs. Keep larger images in an `assets/` folder next to the file.

## 2. Make it easy to read

- **Timings in one place**, at the top of the script:

  ```js
  const BEAT = { arrive: 750, ticket: 650, enter: 550, step: 950, end: 800 }; // ms
  ```

- **Name the steps** ("arrive", "ticket", "worker", "ending"), and keep the words that appear on screen in one list or object, not scattered through the code.
- **Colours, sizes and radii as CSS variables** at the top of the `<style>` block (`--blue`, `--card-radius`), not repeated hex values. I swap them for Dew tokens.
- **Move with `transform` and `opacity` where you can.** Say so if you needed something else.
- **Add a reduced-motion version:** a `@media (prefers-reduced-motion: reduce)` rule that shows the end state without the journey.

## 3. Add a short note at the top of the file

Put it in an HTML comment so it travels with the file:

```html
<!--
WHAT IT SHOWS:      one request arriving, being worked on, and ending
STEPS (in order):   1. ... 2. ... 3. ...
USER CAN:           tap a scene to replay it / pause / nothing
SHOULD LOOP?        yes / no
REDUCED MOTION:     show the final frame
LIBRARIES USED:     none / GSAP 3.12 / ...
IN THE STUDIO IT GOES: which page and which section
-->
```

## 4. Also send

- A **screen recording** of it playing (10 to 20 seconds is plenty), so there is something to compare the rebuild against.
- A **screenshot of any state that matters** if it has several (empty, running, finished, error).

## If you are using Claude Code

Paste this to it from inside your project:

> Export this animation as a single self-contained HTML file: all CSS in one `<style>` block and all JavaScript in one `<script>` block, no build step. Put every timing in a `BEAT` object at the top of the script. Put every colour, size and radius in CSS variables at the top of the style block. Keep all on-screen text in one `COPY` object. Add a `prefers-reduced-motion` rule that shows the final state. Add an HTML comment at the top with: what it shows, the steps in order, what the user can do, whether it loops, which libraries it uses. Do not add any library that is not already used.

## What happens next

1. I rebuild it as a React and TypeScript component, with the copy in the Studio's data files and every colour, spacing, radius and shadow taken from Dew.
2. I add the reduced-motion version and tests.
3. I show you the rebuild next to the original, so the person who made it can say what is off.

The goal is that the rebuild looks and moves like the original, and anyone on the team can change its copy and timing afterwards without touching the animation code.

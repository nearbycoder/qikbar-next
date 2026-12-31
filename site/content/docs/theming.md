---
title: Look and language
description: Themes, colors, light and dark, languages and your own words.
group: Guides
order: 9
---

The bar lives in a shadow root: your page's CSS can't break it, and its CSS can't leak out. You change its look with a theme.

## Match your site

```ts
import { qikbar } from '@qikbar/qikbar'

qikbar({ theme: 'auto' })
```

With the script tag, add `data-theme="auto"`. `npx @qikbar/qikbar init` sets it for you.

The bar then reads your page each time it opens, so it also follows your dark mode:

| Value | Where it comes from |
| --- | --- |
| Accent | A design token such as `--primary`, `--color-primary` or `--brand`. Without one, your first colored button, then your first colored link |
| Background, text and font | The page behind your main content |
| Corners | `--radius`, or your first button. At most 16px |

If it picks the wrong one, set that value in your CSS and it keeps yours:

```css
:root {
  --qik-accent: var(--my-brand-color);
}
```

## Use a built-in theme

```ts
import { qikbar } from '@qikbar/qikbar'

qikbar({ theme: 'nord' })
```

`crimson`, red ink on paper or on black, is the default. The others are `marker` (yellow), `ink`, `nord`, `dracula`, `catppuccin`, `tokyo-night`, `rose-pine`, `gruvbox`, `solarized`, `github`, `forest`, `ocean`, `ember` and `paper`, and three with [shaders](#shaders): `blood`, `chrome` and `glass`. [Try them](/themes).

## Make your own

```ts
import { qikbar } from '@qikbar/qikbar'

qikbar({
  theme: {
    accent: '#0a7f5a',
    radius: '6px',
    font: 'Inter, sans-serif',
    dark: { accent: '#5fd6ae' },
  },
})
```

| Value | CSS property | What it changes |
| --- | --- | --- |
| `accent` | `--qik-accent` | The selected row, the caret and focus rings |
| `onAccent` | `--qik-on-accent` | Text on `accent`. Picked for contrast if you leave it out |
| `bg` | `--qik-bg` | The background |
| `fg` | `--qik-fg` | Text. Borders and quieter text are mixed from it |
| `danger` | `--qik-danger` | Actions that destroy something. The text on it is picked for contrast |
| `font` | `--qik-font` | The font |
| `radius` | `--qik-radius` | Corners. Buttons and fields inside get smaller ones |
| `width` | `--qik-width` | How wide the bar is |
| `shader` | none | An effect behind the text, see [Shaders](#shaders) |
| `blur` | none | How much the page is blurred behind a see-through shader, such as `'18px'` |

Values inside `light` or `dark` count in that appearance only.

You can also set the properties in your own CSS. A value in `theme` wins over them:

```css
:root {
  --qik-accent: #0a7f5a;
  --qik-radius: 6px;
}
```

To build on a built-in theme, import it from `@qikbar/qikbar/themes`:

```ts
import { qikbar } from '@qikbar/qikbar'
import { nord } from '@qikbar/qikbar/themes'

qikbar({ theme: { ...nord, radius: '2px' } })
```

For anything else, `css` adds rules inside the shadow root. Class names in there are not part of the API and can change in any release.

## Shaders

A shader is a small program that the graphics card runs for every pixel. Three are built in:

| Theme | What it does |
| --- | --- |
| `blood` | Drips from the edges, and the selected row is wet |
| `chrome` | Polished metal that reflects the pointer |
| `glass` | A thick pane that bends light, with the page blurred behind it |

Each works with any colors. Gold instead of chrome:

```ts
import { qikbar } from '@qikbar/qikbar'

qikbar({ theme: { shader: 'chrome', accent: '#e2b33c' } })
```

With the script tag, use `data-theme="blood"`, or `data-shader="blood"` in its place to take the colors from your CSS.

### Write your own

Write a GLSL function `paint`. It gets a point in pixels, counted from the top left corner of the bar, and returns its color and opacity. [Try it live](/themes).

```ts
import { qikbar } from '@qikbar/qikbar'

qikbar({
  theme: {
    shader: `
      vec4 paint(vec2 p) {
        float cloud = fbm(p * .008 + time * .2);
        vec3 c = mix(bg, accent, .3 * cloud);
        if (row.w > 0.) c = mix(c, accent, cover(box(p, row, 0.)));
        return vec4(c, cover(bar(p)));
      }
    `,
  },
})
```

| Value | Type | What it is |
| --- | --- | --- |
| `size` | `vec2` | Width and height of the bar |
| `row` | `vec4` | The selected row: x, y, width and height. The height is 0 without one |
| `mouse` | `vec2` | The pointer |
| `accent`, `bg`, `fg` | `vec3` | The colors of the theme |
| `dark` | `float` | 1 in the dark appearance, otherwise 0 |
| `time`, `since` | `float` | Seconds, and seconds since the bar opened |
| `radius` | `float` | The corners |
| `room` | `float` | How far you can draw below the bar. On the other sides it is 48 pixels, or less at the edge of the window |

| Function | What it returns |
| --- | --- |
| `bar(p)` | The distance to the edge of the bar. Below 0 is inside |
| `box(p, rect, radius)` | The same for any rectangle |
| `cover(distance)` | 1 inside, 0 outside, with a smooth edge |
| `melt(a, b, k)` | Two distances joined like drops |
| `noise(p)`, `fbm(p)`, `hash(p)` | Smooth noise, clouds, and a random number, from 0 to 1 |
| `over(a, b)` | Color `a` on top of color `b` |

Your shader paints the background and the selected row, so paint `row` in `accent` and keep the rest close to `bg`. Otherwise the text is hard to read.

A mistake shows the plain theme and reports an `error` event with the line. The plain theme also shows where WebGL 2 is missing. The shader loads when a theme uses it and draws only while the bar is open and in view. For visitors who prefer reduced motion, it stands still.

## Light and dark

By default the bar follows the page: a `dark` or `light` class or attribute value on `<html>` or `<body>`, such as `data-theme="dark"`, then the page's `color-scheme`, then the visitor's system. It changes along with them. `mode: 'light'` and `mode: 'dark'` fix it.

## Show it in the page

`inline` puts the bar inside an element, always open, instead of in a dialog:

```html
<div id="search"></div>
<script type="module">
  import { qikbar } from 'https://cdn.jsdelivr.net/npm/@qikbar/qikbar@1.0.0/dist/index.js'

  qikbar({ inline: '#search', index: true })
</script>
```

In React, Vue and Solid, `inline` is a prop without a value: `<Qikbar inline />`.

`launcher: true` adds a round button in the corner that opens the bar, and `launcher: 'touch'` shows it on touch screens only.

## Languages

The bar speaks the language in your page's `lang`: English, Spanish, French, German, Portuguese, Italian, Dutch, Japanese, Chinese or Korean. In any other language it is in English. `lang: 'de'` fixes it.

Change single texts with `labels`. The [reference](/docs/api#labels) lists all of them:

```ts
import { qikbar } from '@qikbar/qikbar'

qikbar({
  placeholder: 'Search Acme',
  labels: { empty: 'Nothing here. Try another word.', recent: 'Used lately' },
})
```

Text from right to left works: the bar takes the direction from your page.

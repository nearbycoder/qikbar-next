---
title: Troubleshooting
description: What to check when something doesn't work.
group: Reference
order: 22
---

Start with this. It checks the setup and says how to fix what is wrong:

```sh
npx @qikbar/qikbar doctor
```

## Nothing happens on ⌘K

- Look in the browser's console. A security policy that blocks the script says so there. See [Content-Security-Policy](/docs/production#content-security-policy).
- Something else on the page may use the same key. Try `hotkey: 'mod+j'`.
- While the focus is inside an `<iframe>`, the page doesn't get the keys.
- In your own code, check that `qikbar()` runs in the browser and not only on the server.

## The bar is empty or misses links

The script tag reads links in `nav`, `header` and `aside`. If yours are elsewhere, name them: `data-index="main a"`. With the npm package, `index` is off until you set it.

Links to a part of the same page, such as `#prices`, are left out. Headings with an `id` appear once someone searches.

## Links reload the page

Pass your router's function as [`navigate`](/docs/frameworks).

## There are two bars

There is a script tag and an import, or a component is on the page twice. Keep one, near the root of your app.

## A shortcut doesn't run

- Shortcuts of items work while the bar is closed. Those of actions work while it is open and the item is selected.
- Without a modifier such as `mod`, they are ignored while someone types in a field.
- Browsers keep some keys, such as ⌘N, ⌘T and ⌘W.
- `when` returned false.

## Items from a component don't appear

`useItems` and the others need a mounted `<Qikbar>` from the same import, for example `@qikbar/qikbar/react`. A bar made with `qikbar` from `@qikbar/qikbar` is not found by them. Use the `qikbar` that `@qikbar/qikbar/react` exports.

## An extension doesn't load

A message says so. Check the id in the [marketplace](/extensions), and that your security policy allows `https://qikbar.com`. If the extension opens but finds nothing, the policy may block the site it contacts.

## Copying fails

Browsers let a page copy only on `https:` addresses and `localhost`, and right after a key press or click. If a command loads something first, copy it from a second item.

## The bar is dark on a light page

It follows a `dark` or `light` class, `data-theme` and `color-scheme`, and then the system. If your page has only a light look, set `mode: 'light'`.

## The AI doesn't answer

| Message | Reason |
| --- | --- |
| AI isn’t set up | There is no `ai` option |
| The AI request failed. | The provider refused. Your server's log says why. Often the key is missing |
| You don’t have access to AI answers. | `authorize` is missing or returned false |
| Origin not allowed | The page and the address differ in host. Add the page to `origins`, or let your proxy pass on the `Host` header |
| AI 404 | There is no handler at the address in `ai` |
| Too many questions. Try again later. | `limit` returned false |

## Still stuck

[Open an issue](https://github.com/nearbycoder/qikbar-next/issues) with a small page that shows the problem.

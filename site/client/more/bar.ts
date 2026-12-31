import type { UI } from '../../../packages/qikbar/src/internal'
import type { Context, Item, ListView, Theme } from '../../../packages/qikbar/src/types'
import { burst, year } from './day'
import { ink } from './ink'

const mac = /Mac|iP/.test(navigator.platform)

// ─── A theme for a minute ───────────────────────────────────────────────────

const SHADER = /* glsl */ `
vec3 stars(vec2 p, float cell, float few) {
  vec2 i = floor(p / cell), f = fract(p / cell) - .5;
  float h = hash(i + cell);
  vec2 o = .7 * (vec2(hash(i + 5.), hash(i + 11.)) - .5);
  float s = step(few, h) * smoothstep(.9 + 1.1 * hash(i + 2.), 0., length((f - o) * cell));
  return mix(vec3(1., .86, .82), vec3(.86, .9, 1.), hash(i + 7.)) * s * (.55 + .45 * sin(time * (.6 + h) + h * 80.));
}
vec3 veil(vec2 p) {
  vec3 c = vec3(0);
  float y = p.y / max(size.y, 300.);
  for (float i = 0.; i < 3.; i++) {
    float x = p.x * .0042 + i * 2.3;
    float fold = fbm(vec2(x + time * .035, i * 6. + time * .05)) - .5;
    float hem = .86 - .20 * i + .62 * fold;
    float ray = .35 + .9 * noise(vec2(p.x * .045 + fold * 16. + i * 3., time * .22 + i)) * noise(vec2(p.x * .013 - time * .06, i * 4.));
    float h = hem - y;
    float light = smoothstep(-.02, .05, h) * exp(-max(h, 0.) * (3.1 + i)) * ray;
    c += light * mix(vec3(.98, .10, .20), mix(vec3(.62, .10, .55), vec3(.12, .42, .52), i * .4), smoothstep(.04, .5, h)) * (1. - .2 * i);
  }
  return c;
}
vec4 paint(vec2 p) {
  float b = bar(p), y = p.y / size.y;
  float on = smoothstep(0., 2.4, since - length(p - vec2(60, 28)) / 420.);
  vec3 c = mix(vec3(.016, .015, .034), vec3(.062, .022, .042), y);
  c += on * stars(p, 17., .90) * .5 + on * stars(p + 40., 37., .82) * .9;
  vec3 v = veil(p) * on;
  c = c * (1. - .5 * min(v.r, 1.)) + v * .62;
  /* a falling star, now and then */
  float turn = floor((since + 5.) / 8.), t = fract((since + 5.) / 8.) * 8.;
  vec2 from = vec2(size.x * (.35 + .6 * hash(vec2(turn, 1.))), size.y * .16), dir = normalize(vec2(-1., .42)), q = p - from;
  float along = dot(q, dir), off = abs(dot(q, vec2(-dir.y, dir.x))), head = t * 620.;
  c += on * vec3(1., .92, .9) * step(along, head) * step(0., along) * exp((along - head) / 70.) * smoothstep(1.6, .2, off) * smoothstep(1.1, .5, t);
  /* the moon */
  vec2 m = p - vec2(size.x - 34., 28.);
  float moon = max(length(m) - 12., 11. - length(m - vec2(-5.6, -3.5)));
  c = mix(c, vec3(1., .93, .88) * on + c * (1. - on), cover(moon) * .92);
  c += on * vec3(.5, .30, .28) * .3 * exp(-max(length(m) - 12., 0.) / 22.);
  c += (hash(p + fract(time)) - .5) / 90.;
  vec4 all = vec4(c, cover(b));
  if (row.w > 0.) {
    float rough = 3. * (fbm(p * .055) - .5);
    float d = max(box(p, row + vec4(6, 1, -12, -2), 0.) + rough, b);
    all = over(vec4(accent * (1. + .12 * on * sin(p.x * .01 - time * .7)), cover(d) * all.a), all);
  }
  vec3 halo = veil(clamp(p, vec2(0), size)) + vec3(.05, .01, .03);
  return over(all, vec4(halo * 1.3, on * .62 * exp(-max(b, 0.) / 13.) * min(1., .15 + dot(halo, vec3(.8)))));
}`

const NIGHT: Theme = { accent: '#EA2C45', onAccent: '#0A0A0A', bg: '#0A0911', fg: '#F6F1F0', radius: '0', font: 'var(--mono)', shader: SHADER, mode: 'dark' } as Theme

const NIGHTLY = /^(good ?night|aurora)$/i

let day: (() => void) | undefined
function night(bar: UI) {
  if (day) return
  const before = bar.config.theme
  bar.set({ theme: NIGHT })
  const gone = new AbortController()
  const forget = bar.on((e) => { if (e.type == 'close') day?.() })
  const timer = setTimeout(() => day?.(), 60_000)
  day = () => {
    day = undefined
    clearTimeout(timer)
    forget()
    gone.abort()
    // Unless the theme builder chose another one meanwhile.
    if (bar.config.theme == NIGHT) bar.set({ theme: before })
  }
  const { signal } = gone
  addEventListener('keydown', (e) => { if (e.key == 'Escape') day?.() }, { signal, capture: true })
  // Afterwards: a new theme draws the bar again with the text it knows.
  addEventListener('input', (e) => { if (!NIGHTLY.test((e.composedPath()[0] as HTMLInputElement).value?.trim())) setTimeout(() => day?.()) }, { signal, capture: true })
  // A bar in the page never closes. It is left.
  if (bar.config.inline) addEventListener('focusout', () => day?.(), { signal })
}

// ─── A place to walk around in ──────────────────────────────────────────────

const MOD = mac ? '⌘' : 'Ctrl'

interface State { at: string; has: string[]; moves: number; said: string; asked: number }
type Way = [title: string, icon: string, act: (s: State) => void]
interface Room { name: string; text(s: State): string; ways(s: State): (Way | false)[] }

const go = (at: string, said = '') => (s: State) => { s.at = at; s.said = said }
const say = (said: string) => (s: State) => { s.said = said }
const take = (what: string, said: string) => (s: State) => { s.has.push(what); s.said = said }

const ROOMS: Record<string, Room> = {
  front: {
    name: 'Behind the search box',
    text: (s) => `You are behind the search box. It is dark here and it smells of ink.\n\n${s.has.includes('cursor') ? 'There is a hole in the floor where the text cursor stood.' : 'The text cursor stands in the middle of the room like a lamp post. It goes on. It goes off. It goes on.'}\n\nStairs lead down. Something hums in the east.`,
    ways: (s) => [
      !s.has.includes('cursor') && ['Take the cursor', 'text', take('cursor', 'It comes loose. It is warm, and it lights your hand about half of the time.')],
      ['Go down the stairs', 'arrow-down', (s) => s.has.includes('cursor') ? go('stairs')(s) : say('It is pitch dark down there. You are likely to be eaten by a modal.')(s)],
      ['Go east', 'arrow-right', go('engine')],
      ['Look up', 'arrow-up', say('High above you, in letters as tall as a house, back to front: **ereh epyT**')],
    ],
  },
  engine: {
    name: 'The engine room',
    text: (s) => `Hundreds of titles hang here in rows, sorted by how much you would like them. The engine reads all of them, sighs, and waits for the next key.\n\n${s.has.includes('K') ? 'There is a clean square in the dust on the floor.' : 'A small black square lies on the floor, under a typo.'}`,
    ways: (s) => [
      !s.has.includes('K') && ['Pick up the square', 'keyboard', take('K', 'It is a key. There is a **K** on it. Somewhere a keyboard says “boo” instead of “book”.')],
      ['Fix the typo', 'edit', say('You fix it. The engine looks a little hurt. It had already understood.')],
      ['Go west', 'back', go('front')],
    ],
  },
  stairs: {
    name: 'The long list',
    text: () => 'The stairs are rows of a list. You pass row 200, then row 9,000. Only the ones near you are really there.\n\nAt the bottom there is a cellar on the left and a door on the right.',
    ways: () => [
      ['Go to the cellar', 'back', go('cellar')],
      ['Go to the door', 'arrow-right', go('door')],
      ['Climb back up', 'arrow-up', go('front', 'It takes a while. The rows above you are made again as you climb.')],
    ],
  },
  cellar: {
    name: 'The cellar of old popups',
    text: (s) => `Banners are stacked to the ceiling. Newsletters, surveys, an app that wanted to be opened instead.\n\n${s.has.includes(MOD) ? 'The cookie banner sleeps. It is smiling.' : 'One is still awake. It asks, very softly, if you accept cookies.'}`,
    ways: (s) => [
      !s.has.includes(MOD) && ['Accept', 'check', take(MOD, `Nobody has said yes in years. It gives you a cookie. Baked into it is a key that says **${MOD}**.`)],
      !s.has.includes(MOD) && ['Decline', 'x', say(['It asks again.', 'It asks again, in a smaller font.', 'It asks if you would like to manage your preferences.'][s.asked % 3]!)],
      ['Go back to the stairs', 'arrow-up', go('stairs')],
    ],
  },
  door: {
    name: 'The door',
    text: (s) => `A door with no handle. In the middle are two square holes, side by side. ${s.has.includes('K') || s.has.includes(MOD) ? 'They are about as big as what you have in your pocket.' : 'Something belongs in them.'}\n\nThere is light under the door.`,
    ways: (s) => [
      s.has.includes('K') && s.has.includes(MOD)
        ? [`Press ${MOD} and K`, 'command', go('end')]
        : ['Push', 'arrow-right', say(s.has.includes('K') || s.has.includes(MOD) ? 'One hole is still empty. The door knows.' : 'It does not move. It has been waiting for the right shortcut.')],
      ['Knock', 'bell', say('Somebody inside says: “No results.”')],
      ['Go back to the stairs', 'back', go('stairs')],
    ],
  },
  end: {
    name: 'Outside',
    text: (s) => `Click. The door opens at once. That is the whole idea.\n\nBehind it is a bright room, with a page, and a search box on the page. Somebody sits in front of it and reads this. They look nice.\n\nYou got out in ${s.moves} moves. Something red comes down the stairs behind you.`,
    ways: () => [
      ['Step out', 'arrow-right', () => {}],
      ['Do it again', 'refresh', (s) => Object.assign(s, { at: 'front', has: [], moves: 0, said: '', asked: 0 })],
    ],
  },
}

function walk(bar: UI): ListView {
  const s: State = { at: 'front', has: [], moves: 0, said: '', asked: 0 }
  // On a phone the bar leaves out the pane beside a list. Here it is the story, so it goes on top.
  bar.style('more', '@media(max-width:480px){.f:has(>.p){flex-direction:column}.f>.p{display:block;order:-1;flex:none;min-height:0;max-height:min(330px,44vh);border:0;border-bottom:1px solid var(--e)}}')
  const view = (): ListView => {
    const room = ROOMS[s.at]!
    const detail = `## ${room.name}\n\n${s.said ? `> ${s.said}\n\n` : ''}${room.text(s)}${s.has.length ? `\n\n*You have: ${s.has.map((it) => (it == 'cursor' ? 'the cursor' : `the ${it} key`)).join(', ')}.*` : ''}`
    return {
      title: 'Down here',
      placeholder: 'What do you do?',
      empty: 'You can’t do that here.',
      split: true,
      onClose: () => bar.style('more', ''),
      list: room.ways(s).filter((way) => !!way).map(([title, icon, act]): Item => ({
        id: `${s.at}:${title}`, title, icon, detail,
        run(ctx: Context) {
          if (title == 'Step out') {
            ctx.close()
            ink('pour')
            return { toast: 'Good night, then. You can say that to the bar, too.' }
          }
          s.said = ''
          s.moves++
          if (title == 'Decline') s.asked++
          act(s)
          ctx.render(view())
          ctx.setQuery('')
          bar.announce([s.said, ROOMS[s.at]!.name, ROOMS[s.at]!.text(s)].join(' ').replace(/\*/g, ''))
        },
      })),
    }
  }
  return view()
}

// ─── What the bar answers ───────────────────────────────────────────────────

export function answer(query: string, bar: UI): Item[] {
  if (NIGHTLY.test(query)) {
    // This file may arrive after the person has gone on.
    if (bar.isOpen && bar.frame.query.trim() == query.trim()) night(bar)
    return [{ id: 'more:night', title: 'Good night', subtitle: 'The window is open. It is cold, but look.', icon: 'moon', run: () => ({ toast: 'Sleep well' }) }]
  }
  if (/year/i.test(query)) return [{ id: 'more:year', title: 'Happy new year', subtitle: `${year()} is a good number`, icon: 'star', run: (ctx) => { ctx.close(); burst(year()) } }]
  return [{ id: 'more:walk', title: 'Go behind the search box', subtitle: 'Nobody has been there for a while', icon: 'terminal', run: () => walk(bar) }]
}

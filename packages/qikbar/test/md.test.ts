// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { live, md, mount } from '../src/md'
import { fakeUI, tick } from './fake-ui'

const html = (source: string) => md(source).innerHTML

describe('md', () => {
  it('never parses HTML', () => {
    expect(html('<img src=x onerror=alert(1)> **bold**')).toBe('<p>&lt;img src=x onerror=alert(1)&gt; <strong>bold</strong></p>')
    expect(html('```\n<script>x</script>\n```')).toContain('&lt;script&gt;')
  })

  it('keeps only http, mailto and relative URLs', () => {
    for (const bad of ['javascript:alert(1)', 'JaVaScript:alert(1)', '\u0000javascript:alert(1)', 'data:text/html,x', 'vbscript:x', 'java\tscript:x', 'java\nscript:x']) {
      const out = html(`[click](${bad}) ![pic](${bad})`)
      expect(out).not.toMatch(/<a |<img /)
      expect(out).toContain('click')
    }
    for (const good of ['https://a.b/c_(d)', '/x?a=b:c', '#top', './y', 'page.html', 'mailto:a@b.c']) expect(html(`[go](${good})`)).toContain(`href="${good}"`)
  })

  it('formats inline text', () => {
    expect(html('**a *b* c** *it **b** x* ***both*** ~~no~~ __s__ _e_')).toBe(
      '<p><strong>a <em>b</em> c</strong> <em>it <strong>b</strong> x</em> <strong><em>both</em></strong> <del>no</del> <strong>s</strong> <em>e</em></p>')
    expect(html('2 * 3 * 4, snake_case_name, \\*plain\\*')).toBe('<p>2 * 3 * 4, snake_case_name, *plain*</p>')
    expect(html('`**x**` and ``a`b``')).toBe('<p><code>**x**</code> and <code>a`b</code></p>')
    expect(html('a  \nb\\\nc<br>d')).toBe('<p>a<br>b<br>c<br>d</p>')
  })

  it('links bare URLs once, without trailing punctuation', () => {
    expect(html('see https://qikbar.com/a_b_c.')).toContain('href="https://qikbar.com/a_b_c"')
    expect(html('**https://a.b**')).toContain('>https://a.b</a></strong>')
    expect(html('[visit https://other.com](https://example.com)').match(/<a /g)).toHaveLength(1)
    expect(html('![see https://example.com](https://img.example.com/a.png)')).toMatch(/^<p><img src="https:\/\/img.example.com\/a.png" alt="see https:\/\/example.com"/)
    expect(html('[![a](b.png)](https://c.d "t")')).toMatch(/<a [^>]*><img [^>]*><\/a>/)
  })

  it('renders headings, rules, quotes and code', () => {
    expect(html('# One #\n### Three\ntext\n---')).toBe('<h1>One</h1><h3>Three</h3><p>text</p><hr>')
    expect(html('> a\n> - b\n>\n> > c')).toBe('<blockquote><p>a</p><ul><li>b</li></ul><blockquote><p>c</p></blockquote></blockquote>')
    expect(html('```ts\n# x\n\ny\n```\nz')).toMatch(/<figcaption><span>ts<\/span><button type="button">Copy<\/button><\/figcaption><pre><code># x\n\ny<\/code><\/pre><\/figure><p>z<\/p>$/)
    expect(html('```\nopen')).toContain('<code>open</code>')
  })

  it('renders lists', () => {
    expect(html('Intro:\n- a\n  - b\n    - c\n- d')).toBe('<p>Intro:</p><ul><li>a<ul><li>b<ul><li>c</li></ul></li></ul></li><li>d</li></ul>')
    expect(html('3. a\n   - b\n\n4. c\n\n   more')).toBe('<ol start="3"><li>a<ul><li>b</li></ul></li><li>c<p>more</p></li></ol>')
    expect(html('\t- a\n\t\t- b')).toBe('<ul><li>a<ul><li>b</li></ul></li></ul>')
    expect(html('- [x] done\n- [ ] not')).toBe('<ul><li><input type="checkbox" disabled="" checked="">done</li><li><input type="checkbox" disabled="">not</li></ul>')
    expect(html('- a\n1. b')).toBe('<ul><li>a</li></ul><ol><li>b</li></ol>')
    expect(html('- a\n  ```\n  x\n  ```')).toContain('<code>x</code>')
  })

  it('renders tables', () => {
    expect(html('Prices\n| a | b |\n|---|--:|\n| 1 | **2** |\n| x \\| y | |')).toBe(
      '<p>Prices</p><div><table><thead><tr><th>a</th><th align="right">b</th></tr></thead><tbody><tr><td>1</td><td align="right"><strong>2</strong></td></tr><tr><td>x | y</td><td align="right"></td></tr></tbody></table></div>')
  })

  it('survives hostile input', () => {
    const start = performance.now()
    for (const s of ['> ', '- ', '*', '`', '[', '![', '**_', '_a', '<', '|', '~~', '# ', '(', '``a', '[a](', '- [ ] ', '\\', '  ', '1. ', '***a ']) html(s.repeat(4000) + 'x')
    expect(performance.now() - start).toBeLessThan(5000)
  })
})

describe('live', () => {
  const sample = '# T\n\nHi **there**\n\n1. a\n\n2. b\n   - c\n\n```js\nx\n\ny\n```\n\n| a | b |\n|--|--|\n| 1 | 2 |\n\nend'
  it('ends the same as a full render at every step', () => {
    const el = document.createElement('div')
    const render = live(el)
    for (let i = 1; i <= sample.length; i++) {
      render(sample.slice(0, i))
      expect(el.innerHTML).toBe(html(sample.slice(0, i)))
    }
  })

  it('keeps nodes of finished blocks', () => {
    const el = document.createElement('div')
    const render = live(el)
    render('# T\n\none\n\ntw')
    const [a, b, c] = el.childNodes
    render('# T\n\none\n\ntwo')
    expect(el.childNodes[0]).toBe(a)
    expect(el.childNodes[1]).toBe(b)
    expect(el.childNodes[2]).not.toBe(c)
    render('# T')
    expect(el.childNodes).toHaveLength(1)
    expect(el.firstChild).toBe(a)
  })
})

describe('detail view', () => {
  it('shows text and metadata, and copies the source', async () => {
    const { ui, host, frame, ctx } = fakeUI()
    const view = { detail: '# Hi\n[in](/docs) [out](https://example.com)', meta: [{ label: 'Site', value: 'x', href: 'javascript:alert(1)' }] }
    const handle = mount(host, view, frame, ui)
    await tick()
    expect(host.querySelector('h1')!.textContent).toBe('Hi')
    expect(host.querySelector('dd')!.innerHTML).toBe('x')
    const actions = handle.actions!()
    expect(actions.map((a) => a.title)).toEqual(['Copy'])
    expect(await actions[0]!.run(ctx, { title: '' })).toEqual({ copy: view.detail })
    const [inside, outside] = host.querySelectorAll('a')
    inside!.click()
    expect(ctx.go).toHaveBeenCalledWith('/docs')
    expect(outside!.target).toBe('_blank')
    handle.focus!()
    const body = host.querySelector('.md')!
    expect(ui.root.activeElement).toBe(body)
    const press = (target: Element) => handle.key!({ key: 'Enter', target } as unknown as KeyboardEvent)
    expect(press(inside!)).toBe(false)
    expect(press(body)).toBe(true)
    expect(ui.settle).toHaveBeenCalledWith({ copy: view.detail }, ctx)
  })

  it('streams, reports errors and ignores a view that was replaced', async () => {
    const { ui, host, frame } = fakeUI()
    const handle = mount(host, { detail: async function* () { yield 'one '; await tick(); yield 'two'; throw new Error('Lost connection') } }, frame, ui)
    await tick()
    expect(host.querySelector('[aria-busy]')!.textContent).toBe('one')
    await tick()
    await tick()
    expect(host.querySelector('p')!.textContent).toBe('one two')
    expect(host.querySelector('[role=alert]')!.textContent).toBe('Lost connection')
    expect(host.querySelector('[aria-busy]')).toBeNull()

    handle.destroy!()
    host.replaceChildren()
    const old = mount(host, { detail: async () => { await tick(); return 'old' } }, frame, ui)
    old.destroy!()
    host.replaceChildren()
    mount(host, { detail: 'new' }, frame, ui)
    await tick()
    await tick()
    expect(host.querySelector('.md')!.textContent).toBe('new')
  })

  it('copies code blocks', async () => {
    const { ui, host, frame, ctx } = fakeUI()
    mount(host, { detail: '```\nx = 1\n```' }, frame, ui)
    await tick()
    const button = host.querySelector('button')!
    button.click()
    await tick()
    expect(ctx.copy).toHaveBeenCalledWith('x = 1')
    expect(button.textContent).toBe('Copied')
  })
})

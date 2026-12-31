import { $ } from '../dom'
import { calm, layer } from './stage'

type Draw = (ctx: CanvasRenderingContext2D) => void

/** A sheet of paper with a corner turned down, on two legs, with a bundle. `step` goes from 0 to 1. */
const sheet = (step: number): Draw => (ctx) => {
  const swing = Math.sin(step * 6.283), lift = Math.abs(Math.cos(step * 6.283)) * 2
  ctx.save()
  ctx.translate(0, -lift)
  ctx.rotate(0.05 + swing * 0.03)
  ctx.beginPath()
  ctx.moveTo(-17, -26); ctx.lineTo(-17, -78); ctx.lineTo(8, -78); ctx.lineTo(19, -67); ctx.lineTo(19, -26); ctx.closePath()
  ctx.moveTo(8, -78); ctx.lineTo(8, -67); ctx.lineTo(19, -67)
  // Its text, and the arm with the stick
  ctx.moveTo(-10, -42); ctx.lineTo(9, -42)
  ctx.moveTo(-10, -34); ctx.lineTo(3, -34)
  ctx.moveTo(19, -44); ctx.lineTo(30, -45)
  ctx.moveTo(30, -45); ctx.lineTo(-27, -87)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(-33, -80, 9.5, 0, 7)
  ctx.moveTo(-32, -89); ctx.lineTo(-25, -95)
  ctx.moveTo(-30, -89); ctx.lineTo(-21, -88)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(1, -54, 2.1, 0, 7); ctx.arc(10, -54, 2.1, 0, 7)
  ctx.fill()
  ctx.restore()
  ctx.beginPath()
  for (const s of [1, -1]) {
    const x = swing * s * 11, up = Math.max(0, Math.cos(step * 6.283) * s) * 5
    ctx.moveTo(1 + s * 5, -27 - lift); ctx.quadraticCurveTo(3 + s * 4 + x * 0.6, -14, s * 3 + x, -2 - up); ctx.lineTo(s * 3 + x + 7, -2 - up)
  }
  ctx.stroke()
}

const print = (side: number): Draw => (ctx) => {
  ctx.beginPath()
  ctx.ellipse(2, side * 5, 5.4, 2.5, side * 0.12, 0, 7)
  ctx.ellipse(-7, side * 5, 2.3, 1.9, 0, 0, 7)
  ctx.fill()
}

let busy = false

/** Rubbing a crayon over the empty part of the page. */
/** `up` says that the first press has ended before this file was here. */
export function lost(first?: PointerEvent, up?: AbortSignal) {
  const main = $('.lost')!
  const stage = main.closest('body')!
  /** On the page, but not on something to use or a text to select. */
  const free = (e: PointerEvent) => {
    const el = e.target as Element
    if (!main.contains(el) || el.closest('a, button')) return false
    const range = document.createRange()
    range.selectNodeContents(el)
    return !el.matches('h1, p') || ![...range.getClientRects()].some((r) => e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom)
  }

  const begin = async (e: PointerEvent, up?: AbortSignal) => {
    if (busy || !free(e)) return
    busy = true
    if (!up) {
      const lift = new AbortController()
      addEventListener('pointerup', () => lift.abort(), { once: true })
      up = lift.signal
    }
    await document.fonts.load('40px Title', 'This page').catch(() => {})
    const still = calm()
    let idle = 0
    let before: [number, number] | undefined
    let dirty = true
    let rubbed = 0
    let gone = -1
    let paper: HTMLCanvasElement
    let mask: HTMLCanvasElement
    let grain: CanvasPattern
    let size = ''
    let scale = 1
    let spot = { x: 0, y: 0, zoom: 1 }

    const make = (w: number, h: number) => Object.assign(document.createElement('canvas'), { width: w, height: h })
    /** Wax only catches on the high points of the paper. */
    const wax = (color: number[], much: number) => {
      const tile = make(256, 256)
      const ctx = tile.getContext('2d')!
      const data = ctx.createImageData(256, 256)
      for (let i = 0; i < 65536; i++) {
        const fibre = Math.sin((i % 256) * 0.29) * Math.sin((i >> 8) * 0.34) * 0.08
        data.data.set([...color, 255 * Math.max(0, Math.min(1, (Math.random() + fibre - 1 + much) * 3))], i * 4)
      }
      ctx.putImageData(data, 0, 0)
      return ctx.createPattern(tile, 'repeat')!
    }
    const at = (ctx: CanvasRenderingContext2D, x: number, y: number, how: Draw) => {
      ctx.save()
      ctx.translate(spot.x + x * spot.zoom, spot.y + y * spot.zoom)
      ctx.scale(spot.zoom, spot.zoom)
      how(ctx)
      ctx.restore()
    }
    /** What was pressed into the paper from the other side. */
    const lay = () => {
      const [w, h] = [canvas.clientWidth, canvas.clientHeight]
      scale = fit()
      size = [canvas.width, canvas.height].join()
      const box = main.getBoundingClientRect()
      const left = Math.max(parseFloat(getComputedStyle(stage).paddingLeft), 20)
      const under = main.querySelector('button')!.getBoundingClientRect().bottom - box.top + 34
      const wide = w > 900
      spot = wide ? { x: w * 0.52, y: h * 0.2, zoom: Math.min(1.35, w / 1050) } : { x: left, y: under, zoom: Math.min(1, (w - left * 2) / 350) }
      paper = make(canvas.width, canvas.height)
      const kept = mask
      mask = make(canvas.width, canvas.height)
      if (kept) mask.getContext('2d')!.drawImage(kept, 0, 0)
      const ctx = paper.getContext('2d')!
      ctx.scale(scale, scale)
      ctx.fillStyle = wax(color('--red'), 0.2)
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = ctx.strokeStyle = grain = wax(color('--red'), 0.93)
      at(ctx, 0, 34, (ctx) => {
        ctx.font = '34px Title, monospace'
        ctx.letterSpacing = '1px'
        ctx.fillText('THIS PAGE WENT', 0, 0)
        ctx.fillText('FOR A WALK', 0, 42)
        ctx.font = '15px Mono, monospace'
        ctx.letterSpacing = '0px'
        ctx.fillText('It said it would be right back.', 0, 76)
      })
      // A watermark, as good paper has.
      ctx.lineWidth = 1.2
      for (let r = 60; r < w * 1.2; r += 26) {
        ctx.globalAlpha = 0.28
        ctx.beginPath()
        ctx.arc(w * 0.18, -90, r, 0, 7)
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    }
    const FLOOR = 232, START = 96
    const steps = (x: number) => Math.floor((x - 26) / 24)

    const view = layer({
      into: main,
      style: { position: 'absolute', inset: 'auto', zIndex: '-1' },
      done: () => { busy = false },
      draw(_, step) {
        const box = main.getBoundingClientRect(), body = stage.getBoundingClientRect()
        Object.assign(canvas.style, { left: '0', top: box.top - body.top + 'px', width: body.width + 'px', height: box.height + 'px' })
        if (!size || size != [Math.round(canvas.clientWidth * scale), Math.round(canvas.clientHeight * scale)].join()) lay(), dirty = true
        idle += step
        if (idle > 14) return false
        // It notices that it was found, and goes on.
        if (gone < 0 && rubbed > 420) gone = 0
        if (gone >= 0 && !still) gone += step, dirty = true
        if (!dirty) return
        dirty = false
        const ctx = canvas.getContext('2d')!
        const w = canvas.clientWidth
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.globalCompositeOperation = 'source-over'
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(paper, 0, 0)
        ctx.setTransform(scale, 0, 0, scale, 0, 0)
        ctx.fillStyle = ctx.strokeStyle = grain
        ctx.lineWidth = 3.2
        ctx.lineCap = ctx.lineJoin = 'round'
        const x = START + Math.max(0, gone - 0.6) * 46
        if (spot.x + (x - 60) * spot.zoom < w) at(ctx, x, FLOOR, sheet(Math.max(0, gone - 0.6) * 0.96))
        for (let i = 0; i <= steps(x - 34); i++) at(ctx, 26 + i * 24, FLOOR + 3 + 2 * Math.sin(i), print(i % 2 ? 1 : -1))
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.globalCompositeOperation = 'destination-in'
        ctx.drawImage(mask, 0, 0)
      },
    })
    const { canvas, fit, color, signal } = view

    /** A flat piece of crayon: many thin lines side by side, some of which miss. */
    const rub = (from: [number, number], to: [number, number]) => {
      if (!mask) return
      idle = 0
      dirty = true
      const ctx = mask.getContext('2d')!
      const box = canvas.getBoundingClientRect()
      ctx.setTransform(scale, 0, 0, scale, -box.left * scale, -box.top * scale)
      const sheet = [box.left + spot.x + START * spot.zoom, box.top + spot.y + (FLOOR - 45) * spot.zoom] as const
      if (Math.hypot(to[0] - sheet[0], to[1] - sheet[1]) < 70) rubbed += Math.hypot(to[0] - from[0], to[1] - from[1])
      // A press that began before this file was here has begun to select.
      getSelection()?.removeAllRanges()
      // The crayon is held at one angle, whichever way it goes.
      const half = 34
      for (let i = 0; i < 46; i++) {
        const o = (i / 45) * 2 - 1
        const [ox, oy] = [o * half * 0.82, o * half * 0.57 + (Math.random() - 0.5) * 3]
        ctx.strokeStyle = `rgb(0 0 0 / ${Math.random() * 0.85 * (1 - o ** 6)})`
        ctx.lineWidth = 0.8 + Math.random() * 2.2
        ctx.beginPath()
        ctx.moveTo(from[0] + ox, from[1] + oy)
        ctx.lineTo(to[0] + ox + 0.01, to[1] + oy)
        ctx.stroke()
      }
    }
    const press = (e: PointerEvent) => {
      before = undefined
      if (!free(e)) return
      before = [e.clientX, e.clientY]
      if (e.pointerType == 'mouse') return rub(before, before)
      // A finger scrolls the page, so a tap rubs a patch.
      for (let i = -3; i <= 3; i++) rub([before[0] - 60, before[1] + i * 11 - 14], [before[0] + 60, before[1] + i * 11 + 14])
    }
    addEventListener('pointerdown', press, { signal })
    addEventListener('pointermove', (e) => {
      if (!before || !(e.buttons & 1)) return
      for (const part of e.getCoalescedEvents?.() ?? [e]) {
        const now: [number, number] = [part.clientX, part.clientY]
        rub(before, now)
        before = now
      }
    }, { signal, passive: true })
    for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => { before = undefined }, { signal })
    // Only a drag that began on empty paper: text can still be selected.
    addEventListener('selectstart', (e) => { if (before) e.preventDefault() }, { signal })
    // The canvas gets its size in the first frame.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      press(e)
      if (up.aborted) before = undefined
    }))
  }
  addEventListener('pointerdown', (e) => begin(e))
  if (first) begin(first, up)
}

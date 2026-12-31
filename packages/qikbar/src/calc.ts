/** Arithmetic and unit conversions, without `eval`. */

export interface Answer {
  /** For people: in the page's number format, with the unit. */
  value: string
  /** The plain number, for copying. */
  raw: string
  /** For conversions: `5 km → mi`. */
  label?: string
}

// ─── Arithmetic ─────────────────────────────────────────────────────────────

let tokens: string[]
/** The operand just read is a percentage: `80 + 15%` adds 15% of 80. */
let percent: boolean

const is = (pattern: RegExp) => pattern.test(tokens[0] ?? '')
const take = (token: string) => tokens[0] === token && !!tokens.shift()
const need = (token: string) => {
  if (!take(token)) throw 0
}

function sum() {
  let v = product()
  while (is(/^[-+]$/)) {
    const sign = take('-') ? -1 : +take('+')
    percent = false
    const r = product()
    v += sign * (percent ? r * v : r)
    percent = false
  }
  return v
}

function product() {
  let v = unary()
  for (;;) {
    // `%` before another operand is the remainder.
    if (take('*')) v *= unary()
    else if (take('/')) v /= unary()
    else if (take('mod')) v %= unary()
    else if (percent && take('of')) v *= unary()
    // 2pi and 3(4 + 1), but not two numbers in a row, or 5e.
    else if (is(/^([(π]|[a-z]{2,}\d*)$/) && !is(/^of$/)) v *= unary()
    else return v
    percent = false
  }
}

const unary = (): number => (take('-') ? -unary() : take('+') ? unary() : power())

function power() {
  let v = operand()
  for (;;) {
    if (take('!')) {
      if (v < 0 || v > 170 || v % 1) throw 0
      for (let k = v || 1; --k > 0; ) v *= k
      v ||= 1
    } else if (take('%')) {
      v /= 100
      percent = true
    } else if (take('°')) v *= Math.PI / 180
    else break
  }
  return take('^') ? v ** unary() : v
}

const functions: Record<string, (...args: number[]) => number> = {
  log: Math.log10,
  ln: Math.log,
  round: (x, digits = 0) => Math.round(x * 10 ** digits) / 10 ** digits,
}
const constants: Record<string, number> = { π: Math.PI, pi: Math.PI, e: Math.E, tau: Math.PI * 2, phi: (1 + 5 ** 0.5) / 2 }

function operand() {
  const token = tokens.shift() ?? ''
  if (/^[\d.]/.test(token)) return +token.replace(/_/g, '')
  if (token === '(') {
    const v = sum()
    need(')')
    percent = false
    return v
  }
  if (Object.hasOwn(constants, token)) return constants[token]!
  const f = Object.hasOwn(functions, token) ? functions[token] : /^(sqrt|cbrt|abs|floor|ceil|trunc|a?(sin|cos|tan)h?|log2|exp|min|max|hypot)$/.test(token) && (Math as any)[token]
  if (!f) throw 0
  // "max 5" is not a calculation.
  if (!is(/^\($/) && /^(sqrt|cbrt|sin|cos|tan|ln)$/.test(token)) return f(unary())
  need('(')
  const args = [sum()]
  while (take(',')) args.push(sum())
  need(')')
  percent = false
  return f(...args)
}

/** The value of an expression. Throws when it isn't one. */
function evaluate(text: string): number {
  // Thousands: 1,000 but not max(1,000).
  if (!/[a-z]/.test(text)) text = text.replace(/(\d),(?=\d{3}(\D|$))/g, '$1')
  tokens = text
    .replace(/×|(?<=\d) x (?=\d)/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/\*\*/g, '^')
    .replace(/%(?=\s*[\d.(π]|\s*(?!of\b)[a-z])/g, ' mod ')
    .match(/(\d[\d_]*\.?\d*|\.\d+)(e[-+]?\d+)?(?![\d.])|[a-z]+\d*|\S/g) ?? []
  percent = false
  const v = sum()
  if (tokens[0] || !Number.isFinite(v)) throw 0
  return v
}

// ─── Units ──────────────────────────────────────────────────────────────────

/** One kind per line: `label,other,names=size`, in units of the first. A plural s is optional. */
const UNITS = `m,meter,metre=1 km,kilometer,kilometre=1e3 cm,centimeter,centimetre=.01 mm,millimeter,millimetre=.001 µm,um,micron,micrometer=1e-6 nm,nanometer=1e-9 mi,mile=1609.344 yd,yard=.9144 ft,foot,feet,'=.3048 in,inch,inches,"=.0254 nmi=1852
kg,kilogram,kilo=1 g,gram=.001 mg,milligram=1e-6 t,ton,tonne=1e3 lb,pound=.45359237 oz,ounce=.028349523125 st,stone=6.35029318
l,liter,litre=1 ml,milliliter,millilitre=.001 cl=.01 dl=.1 m³,m3,cubicmeter=1e3 gal,gallon=3.785411784 qt,quart=.946352946 pt,pint=.473176473 cup=.2365882365 floz=.0295735295625 tbsp,tablespoon=.01478676478125 tsp,teaspoon=.00492892159375
m²,m2,sqm,squaremeter,squaremetre=1 km²,km2,sqkm=1e6 cm²,cm2=1e-4 ha,hectare=1e4 acre,ac=4046.8564224 ft²,ft2,sqft,squarefoot,squarefeet=.09290304 in²,in2,sqin=.00064516 yd²,yd2,sqyd=.83612736 mi²,mi2,sqmi=2589988.110336
m/s,mps=1 km/h,kmh,kph=.2777777777777778 mph,mi/h=.44704 kn,knot,kt=.5144444444444445 ft/s,fps=.3048
s,sec,second=1 ms,millisecond=.001 min,minute=60 h,hr,hour=3600 d,day=86400 wk,week=604800 mo,month=2629746 yr,y,year=31556952
B,byte=1 kB,kilobyte=1e3 MB,megabyte=1e6 GB,gigabyte=1e9 TB,terabyte=1e12 PB,petabyte=1e15 KiB=1024 MiB=1048576 GiB=1073741824 TiB=1099511627776 bit=.125 kbit=125 Mbit=125e3 Gbit=125e6
J,joule=1 kJ=1e3 cal,calorie=4.184 kcal=4184 Wh=3600 kWh=36e5
W,watt=1 kW,kilowatt=1e3 MW=1e6 hp,horsepower=745.6998715822702
Pa,pascal=1 kPa=1e3 hPa=100 bar=1e5 psi=6894.757293168 atm=101325
rad,radian=1 deg,degree,°=.017453292519943295 turn=6.283185307179586
°C,c,celsius=1+273.15 °F,f,fahrenheit=.5555555555555556+255.3722222222222 K,kelvin=1`

type Unit = { kind: number; label: string; size: number; zero: number }
let units: Map<string, Unit> | undefined

function unit(name: string) {
  if (!units) {
    units = new Map()
    UNITS.split('\n').forEach((line, kind) => {
      for (const part of line.split(' ')) {
        const [names, size] = part.split('=') as [string, string]
        const [factor, zero = 0] = size.split('+')
        const all = names.split(',')
        for (const n of all) units!.set(n.toLowerCase(), { kind, label: all[0]!, size: +factor!, zero: +zero })
      }
    })
  }
  const key = name.replace(/\s|\.$/g, '')
  return units.get(key) ?? units.get(key.replace(/s$/, ''))
}

/** `5 ft 10 in to cm` */
function convert(text: string): Answer | null {
  const [, from, target] = /^(.+)\s(?:in|to|as|=|->|→)\s+(.+)$/.exec(text) ?? []
  const to = target && unit(target)
  if (!to) return null
  let total = 0
  let label = ''
  for (const [, amount, name] of from!.matchAll(/([^a-zµ°'"]+)([^\d,]+(?:\d$)?)/g)) {
    const u = unit(name!)
    if (u?.kind !== to.kind) return null
    // Several parts add up, but 5 °C 3 °F makes no sense.
    if (label && (u.zero || to.zero)) return null
    total += evaluate(amount!) * u.size + u.zero
    label += `${amount!.trim()} ${u.label} `
  }
  return label ? answer((total - to.zero) / to.size, to.label, `${label}→ ${to.label}`) : null
}

function answer(v: number, unit = '', label?: string): Answer {
  // 12 digits hide what binary fractions get wrong; adding 0 turns -0 into 0.
  const n = +v.toPrecision(12) + 0
  const size = Math.abs(n)
  const text = size && (size >= 1e15 || size < 1e-6) ? String(n) : n.toLocaleString(undefined, { maximumFractionDigits: !unit ? 12 : size < 1 ? 8 : 4 })
  return { value: unit ? `${text} ${unit}` : text, raw: String(n), label }
}

/** Looks like a date, a phone number, a version, or 24/7. Numbers don't start with 0, either. */
const OTHER = /^(\d+(-\d+){2,}|[-+\d(). ]*\d{3}[-. ]\d{4}|\d\d?([/.])\d\d?\3(\d\d|\d{4})|24\/7)$|(^|[^\d.,_])0\d/

/** Work out arithmetic or a unit conversion. Null for anything else, quickly. */
export function calc(query: string): Answer | null {
  const text = query.trim().toLowerCase().replace(/=$/, '')
  if (text.length > 200 || !/\d/.test(text) || !/[-+*/^%!×÷−(°=→]|\d *(π|pi|tau|phi)|\d x \d| (in|to|as) |(sqrt|cbrt|sin|cos|tan|ln) /.test(text) || OTHER.test(text)) return null
  try {
    return convert(text) ?? (/^[-+]?[\d._,]+$/.test(text) ? null : answer(evaluate(text)))
  } catch {
    return null
  }
}

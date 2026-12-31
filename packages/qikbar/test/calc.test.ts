import { describe, expect, it } from 'vitest'
import { calc } from '../src/calc'

const raw = (query: string) => calc(query)?.raw

describe('arithmetic', () => {
  it.each([
    ['1 + 2 * 3', 7],
    ['(1 + 2) * 3', 9],
    ['2 ^ 10', 1024],
    ['2 ** 3 ** 2', 512],
    ['2^-1', 0.5],
    ['-3 + 5', 2],
    ['-2^2', -4],
    ['10 / 4', 2.5],
    ['1/2', 0.5],
    ['6 × 7', 42],
    ['6 x 7', 42],
    ['9 ÷ 3 − 1', 2],
    ['0.1 + 0.2', 0.3],
    ['1.05 * 2', 2.1],
    ['.5 * 4', 2],
    ['1e3 + 1', 1001],
    ['1_000 * 2', 2000],
    ['1,000,000 / 4', 250000],
    ['3(4 + 1)', 15],
    ['(1+1)(2+2)', 8],
    ['17 % 5', 2],
    ['5!', 120],
    ['0!', 1],
    ['3! + 1', 7],
    ['0 * -5', 0],
    ['3 + 4 =', 7],
  ])('%s = %d', (query, value) => expect(raw(query)).toBe(String(value)))

  it.each([
    ['15% of 80', 12],
    ['80 + 15%', 92],
    ['200 - 10%', 180],
    ['50%', 0.5],
    ['100 + 5 * 10%', 100.5],
    ['100 + 10% + 10%', 121],
    ['(5 + 5)% of 50', 5],
    ['20% * 50', 10],
  ])('%s = %d', (query, value) => expect(raw(query)).toBe(String(value)))

  it.each([
    ['sqrt(16) + abs(-2)', 6],
    ['sqrt 16', 4],
    ['max(1, 5, 3)', 5],
    ['max(1,500)', 500],
    ['round(3.14159, 2)', 3.14],
    ['log(1000)', 3],
    ['log2(8)', 3],
    ['ln(e)*1', 1],
    ['sin(30°)', 0.5],
    ['cos 0', 1],
    ['2pi', 6.28318530718],
    ['2 * π', 6.28318530718],
    ['e^2', 7.38905609893],
  ])('%s = %d', (query, value) => expect(raw(query)).toBe(String(value)))

  it('formats for people and for copying', () => {
    expect(calc('1000 * 1000')).toEqual({ value: (1e6).toLocaleString(), raw: '1000000', label: undefined })
    expect(calc('10 ^ 20')!.value).toBe('100000000000000000000')
  })
})

describe('units', () => {
  it.each([
    ['5 km in mi', '3.10685596119', 'mi'],
    ['5km to miles', '3.10685596119', 'mi'],
    ['72 f to c', '22.2222222222', '°C'],
    ['100 °C in °F', '212', '°F'],
    ['0 k to c', '-273.15', '°C'],
    ['-40 c to f', '-40', '°F'],
    ['3 cups to ml', '709.7647095', 'ml'],
    ['1 gb in mb', '1000', 'MB'],
    ['1 gib in mib', '1024', 'MiB'],
    ['100 mbit to mb', '12.5', 'MB'],
    ['5 in in cm', '12.7', 'cm'],
    ['30 cm in in', '11.811023622', 'in'],
    ['5 ft 10 in to cm', '177.8', 'cm'],
    ['5\'10" to cm', '177.8', 'cm'],
    ['1 h 30 min in s', '5400', 's'],
    ['100 km/h in mph', '62.1371192237', 'mph'],
    ['2 weeks in days', '14', 'd'],
    ['1 acre to m2', '4046.8564224', 'm²'],
    ['20 m2 to sq ft', '215.278208334', 'ft²'],
    ['2 * 3 kg to lb', '13.2277357311', 'lb'],
    ['1,500 g to kg', '1.5', 'kg'],
    ['1 kwh in j', '3600000', 'J'],
    ['180 deg to rad', '3.14159265359', 'rad'],
  ])('%s', (query, value, unit) => {
    const answer = calc(query)!
    expect(answer.raw).toBe(value)
    expect(answer.value.endsWith(` ${unit}`)).toBe(true)
    expect(answer.label!.endsWith(`→ ${unit}`)).toBe(true)
  })

  it('refuses to mix kinds', () => {
    expect(calc('5 km in kg')).toBeNull()
    expect(calc('5 ft 3 kg in m')).toBeNull()
  })
})

it.each([
  '', ' ', 'settings', 'new file', '42', '-5', '3.14', '1,000', 'pi', 'e', 'c++', 'a+b', 'node-20', 'covid-19', '2-factor', 'mp3', '4x4', 'v2.0-1', '16:9', '24/7',
  '2024-01-15', '2025-12-25', '12/25/2024', '25.12.2024', '2024-01', '1/2/24',
  '555-1234', '555-123-4567', '+1 555 123 4567', '(555) 123-4567', '1-800-555-0199', '020 7946 0958', '123-45-6789',
  '1.2.3', '1.2.3-4', '192.168.1.1', '10.0.0.0/8',
  '2 in 1', 'step 2 of 3', '2 of 3', 'log in to 2', 'max 5', 'round 2', 'change c to f', 'move 3 to top', '5 km', '3 m to 5 km', '2e', '#12',
  'alert(1)', 'constructor(1)', '__proto__ * 2', 'toString(2) + 1', '1 +', '(1 + 2', '1 / 0', '200!', '1'.repeat(201) + '+1', '('.repeat(150) + '1',
])('has no answer for %j', (query) => expect(calc(query)).toBeNull())

it('is cheap enough for every keystroke', () => {
  const start = performance.now()
  for (let i = 0; i < 10_000; i++) calc('toggle dark mode')
  expect(performance.now() - start).toBeLessThan(100)
})

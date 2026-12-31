const ART = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/'

async function get(path, signal) {
  const res = await fetch('https://pokeapi.co/api/v2/' + path, { signal })
  if (!res.ok) throw new Error('PokéAPI is not answering. Try again in a minute.')
  return res.json()
}

const nice = (slug) => slug.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ')

async function entry(id) {
  const p = await get('pokemon/' + id)
  const types = await Promise.all(p.types.map((t) => get('type/' + t.type.name)))
  // Damage of an attack is multiplied for each of the Pokémon's types.
  const damage = {}
  for (const { damage_relations: d } of types)
    for (const [key, factor] of [['double_damage_from', 2], ['half_damage_from', 0.5], ['no_damage_from', 0]]) for (const { name } of d[key]) damage[name] = (damage[name] ?? 1) * factor
  const weak = Object.entries(damage).filter((e) => e[1] > 1).sort((a, b) => b[1] - a[1]).map(([name, n]) => `${nice(name)} ×${n}`)
  const stats = p.stats.map((s) => [{ hp: 'HP' }[s.stat.name] ?? nice(s.stat.name), s.base_stat])
  return `# ${nice(p.name)}\n\n![](${ART}other/official-artwork/${id}.png)\n\n- **Type:** ${p.types.map((t) => nice(t.type.name)).join(', ')}\n- **Weak to:** ${weak.join(', ') || 'nothing'}\n- **Height:** ${p.height / 10} m\n- **Weight:** ${p.weight / 10} kg\n- **Abilities:** ${p.abilities.map((a) => nice(a.ability.name) + (a.is_hidden ? ' (hidden)' : '')).join(', ')}\n\n| Stat | Base | |\n| --- | ---: | --- |\n${stats.map(([k, n]) => `| ${k} | ${n} | ${'█'.repeat(Math.ceil(n / 20))} |`).join('\n')}\n| Total | ${stats.reduce((sum, s) => sum + s[1], 0)} | |`
}

export default {
  id: 'pokedex',
  title: 'Pokédex',
  about: 'Types, weaknesses, abilities and base stats of every Pokémon.',
  icon: 'game',
  tags: ['Fun'],
  items: [
    {
      title: 'Open Pokédex',
      keywords: ['pokedex', 'pokemon', 'stats', 'type', 'weakness', 'pikachu', 'nintendo'],
      run: () => ({
        title: 'Pokédex',
        placeholder: 'Name or number',
        empty: 'No Pokémon with that name or number',
        split: true,
        filter: true,
        list: async (_, { signal }) =>
          (await get('pokemon?limit=2000', signal)).results.map(({ name, url }) => {
            const id = url.split('/').at(-2)
            return {
              id,
              title: nice(name),
              icon: `${ART}${id}.png`,
              // Numbers above 10000 are other forms, which have no number of their own.
              hint: id < 10000 ? `#${id}` : '',
              keywords: [id],
              copy: nice(name),
              detail: () => entry(id),
            }
          }),
      }),
    },
  ],
}

export const demo = 'pokedex'
export const live = 'https://pokeapi.co/api/v2/type/electric'

const named = (...names) => names.map((name) => ({ name }))
const A = 'https://pokeapi.co/api/v2/'
const mock = {
  [A + 'pokemon?limit=2000']: { results: [{ name: 'charizard', url: A + 'pokemon/6/' }, { name: 'mr-mime', url: A + 'pokemon/122/' }, { name: 'charizard-mega-x', url: A + 'pokemon/10034/' }] },
  [A + 'pokemon/6']: {
    name: 'charizard', height: 17, weight: 905, types: [{ type: { name: 'fire' } }, { type: { name: 'flying' } }], abilities: [{ ability: { name: 'blaze' } }, { ability: { name: 'solar-power' }, is_hidden: true }],
    stats: [['hp', 78], ['attack', 84], ['defense', 78], ['special-attack', 109], ['special-defense', 85], ['speed', 100]].map(([name, base_stat]) => ({ base_stat, stat: { name } })),
  },
  [A + 'type/fire']: { damage_relations: { double_damage_from: named('water', 'ground', 'rock'), half_damage_from: named('fire', 'grass', 'ice', 'bug', 'steel', 'fairy'), no_damage_from: [] } },
  [A + 'type/flying']: { damage_relations: { double_damage_from: named('electric', 'ice', 'rock'), half_damage_from: named('grass', 'fighting', 'bug'), no_damage_from: named('ground') } },
  [A + 'pokemon/122']: 500,
}
export const tests = [
  {
    // Rock hits both types twice as hard; ice and ground cancel out. The base stats add up to 534.
    mock, item: 0, type: '6', select: 'Charizard', shows: ['#6', '**Type:** Fire, Flying', '**Weak to:** Rock ×4, Water ×2, Electric ×2\n', '1.7 m', '90.5 kg', 'Blaze, Solar Power (hidden)', '| HP | 78 | ████ |', '| Total | 534 | |'],
    then: { enter: true, copies: 'Charizard' },
  },
  { mock, item: 0, rows: 3, first: 'Charizard', then: { select: 'Mr Mime', fails: 'PokéAPI is not answering' } },
  { mock, item: 0, type: 'zzz', rows: 0 },
]

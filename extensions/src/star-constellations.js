// Latin name, abbreviation when it is not the first three letters, meaning, and a bright star.
const DATA =
  'Andromeda||Princess Andromeda|Alpheratz;Antlia||Air pump;Apus|Aps|Bird of paradise;Aquarius|Aqr|Water bearer|Sadalsuud;Aquila|Aql|Eagle|Altair;Ara||Altar;Aries||Ram|Hamal;Auriga||Charioteer|Capella;Boötes|Boo|Herdsman|Arcturus;Caelum||Chisel;Camelopardalis||Giraffe;Cancer|Cnc|Crab;Canes Venatici|CVn|Hunting dogs|Cor Caroli;Canis Major|CMa|Great dog|Sirius;Canis Minor|CMi|Little dog|Procyon;Capricornus||Sea goat|Deneb Algedi;Carina||Keel of a ship|Canopus;Cassiopeia||Queen Cassiopeia|Schedar;Centaurus||Centaur|Alpha Centauri;Cepheus||King Cepheus|Alderamin;Cetus||Sea monster, or whale|Diphda;Chamaeleon||Chameleon;Circinus||Compasses;Columba||Dove|Phact;Coma Berenices||Hair of Berenice;Corona Australis|CrA|Southern crown;Corona Borealis|CrB|Northern crown|Alphecca;Corvus|Crv|Crow|Gienah;Crater|Crt|Cup;Crux||Southern Cross|Acrux;Cygnus||Swan|Deneb;Delphinus||Dolphin;Dorado||Dolphinfish;Draco||Dragon|Eltanin;Equuleus||Little horse;Eridanus||River Eridanus|Achernar;Fornax||Furnace;Gemini||Twins|Pollux and Castor;Grus||Crane|Alnair;Hercules||Hero Hercules|Kornephoros;Horologium||Clock;Hydra|Hya|Water serpent|Alphard;Hydrus|Hyi|Little water snake;Indus||Indian;Lacerta||Lizard;Leo||Lion|Regulus;Leo Minor|LMi|Little lion;Lepus||Hare|Arneb;Libra||Scales|Zubeneschamali;Lupus||Wolf;Lynx||Lynx;Lyra||Lyre|Vega;Mensa||Table Mountain;Microscopium||Microscope;Monoceros||Unicorn;Musca||Fly;Norma||Level;Octans||Octant, with the south celestial pole;Ophiuchus||Serpent bearer|Rasalhague;Orion||Hunter Orion|Rigel and Betelgeuse;Pavo||Peacock|Peacock;Pegasus||Winged horse|Enif;Perseus||Hero Perseus|Mirfak and Algol;Phoenix|Phe|Phoenix|Ankaa;Pictor||Painter’s easel;Pisces|Psc|Fishes;Piscis Austrinus|PsA|Southern fish|Fomalhaut;Puppis||Stern of a ship|Naos;Pyxis||Ship’s compass;Reticulum||Reticle;Sagitta|Sge|Arrow;Sagittarius|Sgr|Archer|Kaus Australis;Scorpius||Scorpion|Antares;Sculptor|Scl|Sculptor;Scutum|Sct|Shield;Serpens||Serpent|Unukalhai;Sextans||Sextant;Taurus||Bull|Aldebaran and the Pleiades;Telescopium||Telescope;Triangulum||Triangle;Triangulum Australe|TrA|Southern triangle|Atria;Tucana||Toucan;Ursa Major|UMa|Great bear, with the Big Dipper|Alioth and Dubhe;Ursa Minor|UMi|Little bear, with the north celestial pole|Polaris;Vela||Sails;Virgo||Maiden|Spica;Volans||Flying fish;Vulpecula||Little fox'

export default {
  id: 'star-constellations',
  title: 'Constellations',
  about: 'All 88 constellations with abbreviation, meaning and well-known stars.',
  icon: '✨',
  tags: ['Science'],
  items: [
    {
      title: 'Constellations',
      keywords: ['stars', 'night sky', 'astronomy', 'orion', 'zodiac', 'iau'],
      run: () => ({
        title: 'Constellations',
        placeholder: 'Name, meaning or star',
        empty: 'No constellation or bright star of that name',
        list: DATA.split(';').map((line) => {
          const [title, short, meaning, star] = line.split('|')
          return {
            title,
            subtitle: star ? `${meaning}. ${star}` : meaning,
            hint: short || title.slice(0, 3),
            icon: '✨',
            keywords: [short, title.normalize('NFD').replace(/\p{M}/gu, ''), meaning.replace('’', "'")],
            href: `https://en.wikipedia.org/wiki/${encodeURIComponent(title)}_(constellation)`,
            actions: [{ title: 'Copy Name', icon: 'copy', run: () => ({ copy: title }) }],
          }
        }),
      }),
    },
  ],
}

export const demo = 'constellations'
export const tests = [
  { item: 0, rows: 88, first: 'Andromeda', shows: ['Princess Andromeda. Alpheratz', 'And'], then: { pick: 'Orion', opens: 'https://en.wikipedia.org/wiki/Orion_(constellation)' } },
  { item: 0, type: 'betelgeuse', rows: 1, first: 'Orion' },
  { item: 0, type: 'cma', rows: 1, shows: ['Canis Major', 'CMa', 'Great dog. Sirius'] },
  { item: 0, type: 'bootes', then: { action: 'Copy Name', copies: 'Boötes' } },
  { item: 0, type: 'crown', rows: 2 },
  { item: 0, type: 'death star', rows: 0, shows: 'No constellation' },
]

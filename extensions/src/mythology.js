// Greek name, Roman name, what they stand for.
const GODS =
  'Zeus,Jupiter,king of the gods; sky and thunder|Hera,Juno,queen of the gods; marriage|Poseidon,Neptune,sea; earthquakes; horses|Demeter,Ceres,harvest and grain|Athena,Minerva,wisdom; crafts; strategy in war|Apollo,Apollo,music; prophecy; healing; light|Artemis,Diana,hunting; wild animals|Ares,Mars,war|Aphrodite,Venus,love and beauty|Hephaestus,Vulcan,fire; blacksmiths|Hermes,Mercury,messenger; travelers; trade; thieves|Dionysus,Bacchus,wine and theater|Hestia,Vesta,hearth and home|Hades,Pluto,underworld|Persephone,Proserpina,spring; queen of the underworld|Eros,Cupid,desire|Cronus,Saturn,Titan; father of Zeus|Rhea,Ops,Titan; mother of Zeus|Gaia,Terra,Earth|Uranus,Caelus,the heavens|Helios,Sol,Sun|Selene,Luna,Moon|Eos,Aurora,dawn|Nike,Victoria,victory|Tyche,Fortuna,luck|Eris,Discordia,strife|Hypnos,Somnus,sleep|Thanatos,Mors,death|Pan,Faunus,shepherds and the wild|Asclepius,Aesculapius,medicine|Hebe,Juventas,youth|Eirene,Pax,peace|Hecate,Trivia,crossroads and magic|Enyo,Bellona,war and destruction|Leto,Latona,mother of Apollo and Artemis|Boreas,Aquilo,north wind|Zephyrus,Favonius,west wind|Moirai,Parcae,the three Fates|Erinyes,Furies,vengeance|Charites,Graces,charm and beauty|Heracles,Hercules,hero of the twelve labors|Odysseus,Ulysses,hero of the way home from Troy'

export default {
  id: 'mythology',
  title: 'Greek and Roman Gods',
  about: 'Find a god by Greek name, Roman name or what they stand for.',
  icon: 'bolt',
  tags: ['Knowledge'],
  items: [
    {
      title: 'Greek and Roman Gods',
      keywords: ['mythology', 'zeus', 'jupiter', 'goddess'],
      run: () => ({
        title: 'Gods',
        placeholder: 'Greek or Roman name, or “sea”',
        empty: 'No god by that name',
        list: GODS.split('|').map((line) => {
          const [greek, roman, what] = line.split(',')
          return { title: greek, subtitle: what.replace(/;/g, ','), hint: `Roman: ${roman}`, icon: 'bolt', keywords: [roman], copy: `${greek} (Roman: ${roman})` }
        }),
      }),
    },
  ],
}

export const demo = 'greek and roman gods'
export const tests = [
  { item: 0, rows: 42, first: 'Zeus', then: [{ type: 'neptune', rows: 1, first: 'Poseidon', shows: 'sea, earthquakes, horses' }, { enter: true, copies: 'Poseidon (Roman: Neptune)' }] },
  { item: 0, type: 'war', shows: ['Ares', 'Athena', 'Roman: Mars'] },
  { item: 0, type: 'thor', rows: 0, shows: 'No god' },
]

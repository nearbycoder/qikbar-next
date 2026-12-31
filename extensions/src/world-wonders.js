// Name, place, story.
const WONDERS = {
  'Ancient world': 'Great Pyramid of Giza;Egypt;Built about 2560 BC. The only one still standing|Hanging Gardens of Babylon;Iraq;Said to be from about 600 BC. No trace of them has been found|Temple of Artemis;Ephesus, Turkey;Built about 550 BC, rebuilt after a fire in 356 BC, wrecked by the Goths in the 260s|Statue of Zeus at Olympia;Greece;Made by Phidias about 435 BC, lost in the 5th or 6th century|Mausoleum at Halicarnassus;Bodrum, Turkey;Tomb of Mausolus, finished about 350 BC, brought down by earthquakes in the Middle Ages|Colossus of Rhodes;Greece;Bronze statue of Helios, finished about 280 BC, fell in the earthquake of 226 BC|Lighthouse of Alexandria;Egypt;Built about 280 BC, about 100 m high, ruined by earthquakes by the 14th century',
  'New Seven Wonders': 'Great Wall of China;China;Begun in the 7th century BC. Most of what stands is from the Ming dynasty, 1368 to 1644|Petra;Jordan;Capital of the Nabataeans, cut into rock from about the 1st century BC|Christ the Redeemer;Rio de Janeiro, Brazil;Opened in 1931. The statue is 30 m high|Machu Picchu;Peru;Inca estate from about 1450|Chichén Itzá;Yucatán, Mexico;Maya city, at its height from about 600 to 1200|Colosseum;Rome, Italy;Opened in the year 80. It held at least 50,000 people|Taj Mahal;Agra, India;Tomb of Mumtaz Mahal, begun in 1632, finished about 1653',
  'Natural wonders': 'Grand Canyon;Arizona, United States;446 km long and over 1.8 km deep|Great Barrier Reef;Australia;The largest coral reef system, 2,300 km long|Harbor of Rio de Janeiro;Brazil;Bay among granite peaks such as Sugarloaf|Mount Everest;Nepal and China;The highest mountain, 8,849 m|Aurora;Near the poles;Lights where particles from the Sun hit the upper air|Parícutin;Mexico;A volcano that rose from a cornfield in 1943 and went quiet in 1952|Victoria Falls;Zambia and Zimbabwe;108 m high and 1.7 km wide, the largest sheet of falling water',
}

export default {
  id: 'world-wonders',
  title: 'Wonders of the World',
  about: 'The seven ancient, new and natural wonders: where they are and what became of them.',
  icon: '🗿',
  tags: ['Knowledge'],
  items: [
    {
      title: 'Wonders of the World',
      keywords: ['seven wonders', 'ancient', 'landmarks', 'pyramid', 'monuments'],
      run: () => ({
        title: 'Wonders of the World',
        placeholder: 'Wonder or country',
        empty: 'No wonder by that name',
        split: true,
        list: Object.entries(WONDERS).flatMap(([section, all]) =>
          all.split('|').map((line) => {
            const [title, place, story] = line.split(';')
            return { title, section, icon: 'map', keywords: [place], detail: `## ${title}\n\n**${place}**\n\n${story}.`, copy: `${title} (${place}): ${story}.` }
          }),
        ),
      }),
    },
  ],
}

export const demo = 'wonders of the world'
export const tests = [
  { item: 0, rows: 21, first: 'Great Pyramid of Giza', shows: ['The only one still standing', 'Ancient world', 'New Seven Wonders'], then: { type: 'mexico', rows: 2, first: 'Chichén Itzá' } },
  { item: 0, pick: 'Machu', copies: 'Machu Picchu (Peru): Inca estate from about 1450.' },
  { item: 0, type: 'narnia', rows: 0, shows: 'No wonder' },
]

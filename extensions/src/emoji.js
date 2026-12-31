const EMOJI =
  'grinning smile happy😀laughing lol haha😆tears joy lol😂rofl floor lol🤣sweat smile phew😅wink😉blush happy😊innocent angel😇in love hearts🥰heart eyes love😍kiss😘yum tasty😋tongue crazy🤪thinking hmm🤔zipper quiet🤐neutral meh😐smirk😏unamused😒eye roll🙄grimace awkward😬relieved😌sleepy sleep😴mask sick😷fever ill🤒nauseated sick🤢sneeze🤧hot🥵cold🥶dizzy😵mind blown wow🤯cowboy🤠party celebrate🥳cool sunglasses😎nerd🤓confused😕worried😟surprised wow😮flushed embarrassed😳pleading puppy eyes🥺cry sad😢sob crying😭scream fear😱tired😩yawn🥱angry mad😠rage furious😡swearing🤬devil evil😈skull dead💀poop💩clown🤡ghost👻alien👽robot🤖upside down irony🙃melting🫠salute🫡shushing secret🤫facepalm🤦shrug dunno🤷' +
  'wave hello bye👋ok perfect👌pinch small🤏victory peace✌️crossed fingers luck🤞love you🤟call me🤙point left👈point right👉point up👆point down👇thumbs up yes like👍thumbs down no dislike👎fist✊fist bump👊clap applause👏raised hands hooray🙌handshake deal🤝pray thanks please🙏writing✍️muscle strong💪brain smart🧠eyes look👀' +
  'heart love red❤️orange heart🧡yellow heart💛green heart💚blue heart💙purple heart💜black heart🖤white heart🤍broken heart💔sparkling heart💖hundred perfect💯explosion boom💥sweat drops💦dash fast💨speech comment💬thought💭zzz sleep💤' +
  'dog🐶cat🐱mouse🐭rabbit🐰fox🦊bear🐻panda🐼lion🦁cow🐮pig🐷frog🐸monkey🐵chicken🐔penguin🐧bird🐦owl🦉unicorn🦄bee🐝bug🐛butterfly🦋snail🐌turtle🐢snake🐍octopus🐙crab rust🦀fish🐟dolphin🐬whale🐳tree🌲palm🌴cactus🌵clover luck🍀flower rose🌹sunflower🌻mushroom🍄' +
  'apple🍎banana🍌grapes🍇strawberry🍓avocado🥑pizza🍕burger🍔fries🍟taco🌮sushi🍣ramen noodles🍜egg🍳bread🍞cheese🧀cookie🍪cake birthday🎂ice cream🍦popcorn🍿coffee☕tea🍵beer🍺cheers toast🥂wine🍷' +
  'soccer football⚽basketball🏀tennis🎾trophy win🏆medal🏅game controller🎮dice🎲art palette🎨music note🎵guitar🎸headphones🎧movie🎬target goal🎯gift present🎁balloon🎈tada party🎉ribbon🎀' +
  'car🚗bus🚌bike🚲train🚆plane travel✈️rocket launch ship🚀boat⛵house home🏠office building🏢beach🏖️mountain⛰️camping⛺earth globe world🌍map🗺️sun sunny☀️cloud☁️rain🌧️storm⛈️snow❄️snowman⛄rainbow🌈umbrella☔moon night🌙star⭐fire hot lit🔥lightning zap⚡wave ocean🌊' +
  'phone mobile📱laptop computer💻keyboard⌨️camera📷bulb idea💡battery🔋plug🔌money bag💰money flying💸credit card💳email✉️package box📦memo note write📝calendar date📅chart up growth📈chart down📉clipboard📋pin📌paperclip attach📎scissors✂️trash delete🗑️lock secure🔒unlock🔓key🔑hammer🔨tools build🛠️gear settings⚙️link🔗test tube experiment🧪microscope🔬telescope🔭pill medicine💊book📖books📚bell notification🔔megaphone announce📣search magnify🔍hourglass wait⏳alarm clock⏰shopping cart🛒' +
  'check done yes✅check mark✔️cross no wrong❌question❓exclamation❗warning⚠️prohibited🚫construction wip🚧recycle♻️sparkles magic new✨plus➕minus➖arrow right➡️arrow left⬅️arrow up⬆️arrow down⬇️red circle🔴yellow circle🟡green circle🟢blue circle🔵checkered flag finish🏁white flag🏳️pirate☠️'

export default {
  id: 'emoji',
  title: 'Emoji Picker',
  about: 'Find an emoji by name and copy it.',
  icon: 'smile',
  tags: ['Text'],
  items: [
    {
      title: 'Search Emoji',
      keywords: ['smiley', 'emoticon', 'symbol'],
      run: () => ({
        title: 'Emoji',
        placeholder: 'Find an emoji',
        empty: 'No emoji by that name',
        columns: 8,
        grid: [...EMOJI.matchAll(/([a-z ]+)([^a-z ]+)/g)].map(([, words, icon]) => ({
          id: icon,
          title: words,
          icon,
          copy: icon,
        })),
      }),
    },
  ],
}

export const demo = 'search emoji'
export const tests = [
  { item: 0, min: 200, then: [{ type: 'rocket', rows: 1 }, { enter: true, copies: '🚀' }] },
  { item: 0, type: 'love', min: 3 },
  { item: 0, type: 'spreadsheet', rows: 0, shows: 'No emoji by that name' },
  { item: 0, check: ({ rows }) => rows.every((r) => /^\p{RGI_Emoji}$/v.test(r.icon)) || rows.filter((r) => !/^\p{RGI_Emoji}$/v.test(r.icon)).map((r) => r.icon).join() },
]

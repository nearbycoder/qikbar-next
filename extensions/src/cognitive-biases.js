// Name, what it does, what helps.
const BIASES =
  'Anchoring;The first number you hear pulls every later guess toward it;Write down your own estimate before you see theirs|Authority bias;An opinion seems right because of who holds it;Judge the reasons, not the title|Availability heuristic;What comes to mind easily seems more common than it is;Look up how often it really happens|Bandwagon effect;An idea seems better because many people hold it;Ask what you would think if you were the first|Barnum effect;Vague descriptions seem to fit you personally;Ask who they would not fit|Blind spot bias;You see biases in others and not in yourself;Let someone else check your reasoning|Choice-supportive bias;You remember your own choices as better than they were;Write down your reasons when you decide|Confirmation bias;You notice and trust what fits what you already believe;Look for facts that would prove you wrong|Curse of knowledge;You forget what it is like not to know something;Test your explanation on a beginner|Decoy effect;A third, worse offer makes one of the others look good;Compare the two you want without the third|Dunning–Kruger effect;People with little skill tend to overrate it;Ask for feedback from someone experienced|Endowment effect;You value things more because you own them;Ask what you would pay to buy it today|Framing effect;The same fact leads to another choice when put another way;Turn it around: 90% survive means 10% die|Fundamental attribution error;You blame people’s character for what the situation caused;Ask what would make you act that way|Halo effect;One good trait makes everything about a person seem good;Judge each quality on its own|Hindsight bias;Afterward it seems you knew it all along;Write down predictions and check them|Hyperbolic discounting;A small reward now beats a larger one later;Decide for the future in advance|IKEA effect;You value things more when you helped to make them;Ask someone who didn’t|In-group bias;You favor people from your own group;Judge work without names|Loss aversion;Losing hurts about twice as much as winning the same pleases;Look at the final result, not at the change|Mere exposure effect;You like things more because you know them;Ask what a newcomer would choose|Negativity bias;Bad news weighs more than good news;Count both|Optimism bias;You expect to be luckier than others;Look at how it went for people like you|Outcome bias;You judge a decision by its result, not by what was known then;Ask if it was a good bet at the time|Peak–end rule;You remember an experience by its best or worst moment and its end;Take notes while it happens|Placebo effect;A treatment helps because you expect it to;Compare with a group that got nothing real|Planning fallacy;Things take longer than you plan, even when you know this;Use how long the last one took|Recency bias;The latest events count too much;Look at the whole period|Spotlight effect;You think people notice you more than they do;Ask what you remember of others|Status quo bias;You prefer things to stay as they are;Ask if you would choose it if you started today|Sunk cost fallacy;You go on because of what you already spent;Ask if you would start it now|Survivorship bias;You study the winners and miss those that failed;Ask what is missing from the sample'

export default {
  id: 'cognitive-biases',
  title: 'Cognitive Biases',
  about: 'What common thinking errors are, and what helps against each.',
  icon: 'eye',
  tags: ['Knowledge'],
  items: [
    {
      title: 'Cognitive Biases',
      keywords: ['psychology', 'thinking', 'confirmation bias', 'heuristic', 'decision', 'anchoring'],
      run: () => ({
        title: 'Cognitive Biases',
        placeholder: 'Name, or a word from the description',
        empty: 'No bias like that in the list',
        split: true,
        list: BIASES.split('|').map((line) => {
          const [title, what, help] = line.split(';')
          return { title, icon: 'eye', keywords: [`${title} ${what}`.replace(/’/g, "'").replace('–', '-')], detail: `## ${title}\n\n${what}.\n\n**What helps:** ${help}.`, copy: `${title}: ${what}.` }
        }),
      }),
    },
  ],
}

export const demo = 'cognitive biases'
export const tests = [
  { item: 0, rows: 32, first: 'Anchoring', shows: ['pulls every later guess', '**What helps:** Write down your own estimate'] },
  { item: 0, type: 'already spent', rows: 1, first: 'Sunk cost fallacy', then: { enter: true, copies: 'Sunk cost fallacy: You go on because of what you already spent.' } },
  { item: 0, type: 'dunning-kruger', rows: 1 },
  { item: 0, type: 'authority', first: 'Authority bias' },
  { item: 0, type: 'pancake', rows: 0, shows: 'No bias' },
]

// Name, what goes wrong, an example.
const FALLACIES =
  'Ad hominem;Attacks the person instead of the argument;“Why listen to him about taxes? He never finished school.”|Straw man;Answers a twisted, weaker version of what was said;“You want fewer cars downtown? So you want to ban driving.”|False dilemma;Offers two choices when there are more;“Either you support this plan or you hate the city.”|Slippery slope;Claims that one step must lead to a disaster, without showing how;“If we allow one late homework, soon nobody will study.”|Circular reasoning;Uses the conclusion as its own proof;“He is honest, because he says so himself.”|Appeal to authority;Treats a claim as true because someone important said it;“A famous actor takes this vitamin, so it works.”|Appeal to popularity;Treats a claim as true because many believe it;“Millions of people can’t be wrong.”|Appeal to nature;Treats natural as good and artificial as bad;“It is herbal, so it can’t hurt you.”|Appeal to tradition;Treats something as right because it was always done;“We have always done it this way.”|Appeal to emotion;Stirs feelings in place of giving reasons;“Think of the children, and you will vote for this bridge.”|Appeal to ignorance;Takes a lack of proof against something as proof for it;“Nobody has shown that ghosts don’t exist, so they do.”|Hasty generalization;Draws a rule from too few cases;“Two taxi drivers were rude. People here are rude.”|Post hoc;Assumes that what came first was the cause;“I wore these socks and we won, so the socks did it.”|Correlation as causation;Takes two things that go together as cause and effect;“Ice cream sales and drownings rise together, so ice cream is dangerous.”|Red herring;Changes the subject;“Why discuss my expenses when there is hunger in the world?”|Tu quoque;Answers criticism by pointing out the same fault in the critic;“You say smoking is bad, but you smoke too.”|No true Scotsman;Changes the definition to shut out a counterexample;“No real fan would leave early.” “Ann did.” “Then she is no real fan.”|Burden of proof;Demands that others disprove a claim instead of proving it;“Show me that it doesn’t work.”|Sunk cost;Goes on because of what was already spent;“We put two years into this, so we can’t stop now.”|Gambler’s fallacy;Expects chance to even itself out;“Five heads in a row, so tails is due.”|Middle ground;Assumes that the truth lies halfway between two claims;“You say 2 + 2 is 4, he says 6, so let us agree on 5.”|Cherry picking;Shows only the evidence that fits;“These three customers love it,” without the forty who left.|Loaded question;Hides a claim inside a question;“Have you stopped cheating at cards?”|Equivocation;Uses one word in two meanings;“Laws need a lawmaker. Gravity is a law, so someone made it.”|Composition;Assumes that what is true of the parts is true of the whole;“Every player is great, so the team must be great.”|Division;Assumes that what is true of the whole is true of each part;“The company is rich, so everyone who works there is.”'

export default {
  id: 'logical-fallacies',
  title: 'Logical Fallacies',
  about: 'Name the flaw in an argument, with a short example of each.',
  icon: 'scale',
  tags: ['Knowledge'],
  items: [
    {
      title: 'Logical Fallacies',
      keywords: ['argument', 'debate', 'reasoning', 'straw man', 'ad hominem', 'critical thinking', 'logic'],
      run: () => ({
        title: 'Logical Fallacies',
        placeholder: 'Name, or a word from the description',
        empty: 'No fallacy like that in the list',
        split: true,
        list: FALLACIES.split('|').map((line) => {
          const [title, what, example] = line.split(';')
          return { title, icon: 'scale', keywords: [`${title} ${what}`.replace(/’/g, "'")], detail: `## ${title}\n\n${what}.\n\n> ${example}`, copy: `${title}: ${what}. Example: ${example}` }
        }),
      }),
    },
  ],
}

export const demo = 'logical fallacies'
export const tests = [
  { item: 0, rows: 26, first: 'Ad hominem', shows: 'Attacks the person instead of the argument.' },
  { item: 0, type: 'twisted', rows: 1, first: 'Straw man', then: { enter: true, copies: 'Straw man: Answers a twisted, weaker version of what was said. Example: “You want fewer cars downtown? So you want to ban driving.”' } },
  { item: 0, type: "gambler's", rows: 1 },
  { item: 0, type: 'pancake', rows: 0, shows: 'No fallacy' },
]

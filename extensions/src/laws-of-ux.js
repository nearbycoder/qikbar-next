// Name, what it says, what to do.
const LAWS =
  'Aesthetic–usability effect;People find good-looking interfaces easier to use;Polish the look, but test without it: beauty hides problems|Doherty threshold;Work flows when the computer answers within 400 ms;Respond at once, and show progress when you can’t|Fitts’s law;The time to hit a target grows with its distance and shrinks with its size;Make important buttons large and close to where the pointer is|Goal-gradient effect;People speed up as they get closer to a goal;Show how much is done and how little is left|Hick’s law;The time to decide grows with the number and complexity of choices;Show fewer options at once and recommend one|Jakob’s law;People spend most of their time on other sites, and expect yours to work the same way;Use patterns they already know|Common region;Things inside one border or background look like a group;Use a card or a shaded area to join related parts|Proximity;Things close together look related;Put labels next to their fields and space between groups|Prägnanz;The eye reads complex shapes in the simplest way it can;Use simple, clear shapes|Similarity;Things that look alike seem to work alike;Make links look like links, and nothing else|Uniform connectedness;Things joined by a line or color look most related;Connect steps that belong together|Miller’s law;People hold about seven items in working memory, give or take two;Break long content into small chunks|Occam’s razor;Of designs that work equally well, the simplest is best;Remove parts until something breaks|Pareto principle;About 80% of the effects come from 20% of the causes;Work first on the features most people use|Parkinson’s law;Work fills the time it is given;Set short limits and fill in what you already know|Peak–end rule;People judge an experience by its most intense moment and its end;Take care of the hardest step and the last screen|Postel’s law;Be liberal in what you accept and strict in what you send;Accept phone numbers and dates in any format|Serial position effect;People remember the first and last items best;Put key actions at the ends of a list|Tesler’s law;Every system has some complexity that can’t be removed;Let the software carry it, not the person|Von Restorff effect;Among similar things, the different one is remembered;Make only the main action stand out|Zeigarnik effect;People remember unfinished tasks better than finished ones;Show open steps, such as an incomplete profile'

export default {
  id: 'laws-of-ux',
  title: 'Laws of UX',
  about: 'Rules of thumb for interface design, with what each one asks you to do.',
  icon: 'layers',
  tags: ['Design'],
  items: [
    {
      title: 'Laws of UX',
      keywords: ['design principles', 'usability', 'hick', 'fitts', 'gestalt', 'interface', 'psychology'],
      run: () => ({
        title: 'Laws of UX',
        placeholder: 'Name or topic, such as “memory”',
        empty: 'No law like that in the list',
        split: true,
        list: LAWS.split('|').map((line) => {
          const [title, what, tip] = line.split(';')
          return { title, icon: 'layers', keywords: [what, tip, title.replace('’', "'")], detail: `## ${title}\n\n${what}.\n\n**In practice:** ${tip}.`, copy: `${title}: ${what}.` }
        }),
      }),
    },
  ],
}

export const demo = 'laws of ux'
export const tests = [
  { item: 0, rows: 21, shows: ['easier to use.', '**In practice:** Polish the look'] },
  { item: 0, type: "hick's", rows: 1, then: { enter: true, copies: 'Hick’s law: The time to decide grows with the number and complexity of choices.' } },
  { item: 0, type: 'button', first: 'Fitts’s law' },
  { item: 0, type: 'pancake', rows: 0, shows: 'No law' },
]

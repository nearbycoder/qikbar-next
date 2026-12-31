// Title, words to find it by, and steps. `!` marks what needs an ambulance at once. Follows St John Ambulance (2025–26), AHA and Red Cross (2024–25) advice.
const DATA = `!Not breathing, adult CPR|heart stopped unconscious cardiac arrest gasping|Gasps don’t count as breathing.|Press hard and fast in the middle of the chest: 5 to 6 cm deep, 100 to 120 times a minute.|Let the chest rise fully each time.|If trained, give 2 breaths after every 30 presses. If not, keep pressing.|Send someone for a defibrillator (AED). Switch it on and follow it.|Go on until help takes over.
!Unconscious but breathing|recovery position passed out|Roll them onto their side, head tilted back.|With a neck or back injury, move them only if you must.|Keep checking. If breathing stops or is only gasps, start CPR.
!Choking, adult or child over 1|airway heimlich food stuck|If they can cough or speak, have them cough.|If not, lean them forward and give 5 firm blows between the shoulder blades.|Then 5 thrusts: a fist above the navel, pull in and up.|Repeat 5 and 5. If they pass out, start CPR.|No belly thrusts for babies or in pregnancy: thrust on the chest.
!Severe bleeding|blood wound cut tourniquet|Press hard on the wound with a clean cloth and do not let go.|Leave anything stuck in it, and press beside it.|Bandage it firmly. If blood soaks through, press harder.|If an arm or leg keeps pouring, use a tourniquet above the wound, not on a joint. Note the time.
!Stroke|face arm speech fast|Face: does one side droop?|Arms: does one drift down?|Speech: is it slurred or odd?|One yes is enough to call. Note when it began.|Nothing to eat or drink.
!Heart attack|chest pain pressure|Sit them down, knees bent.|Let them slowly chew one 300 or 325 mg aspirin, unless allergic, under 16 or told not to.|If they collapse and don't breathe normally, start CPR.
!Severe allergic reaction|anaphylaxis epipen epinephrine swelling sting nuts|Use their adrenaline (epinephrine) injector now, in the outer thigh.|Lay them down with legs raised. If breathing is hard, sit them up.|Not better after 5 minutes? Use a second injector.
!Poisoning|swallowed overdose chemicals|Find out what, how much and when. Keep the packaging.|Do not make them vomit. Give nothing to eat or drink.
!Heatstroke|hot sun confused|Move them to a cool place. Take off outer clothing.|Cool them fast: best in cold water up to the neck, or wet them all over and fan them. Stay with them.
Seizure|epilepsy fit convulsion|Call if it is their first, lasts over 5 minutes, repeats, or they are hurt or pregnant.|Time it. Clear hard things away and cushion the head.|Do not hold them down or put anything in the mouth.|When it stops, roll them onto their side.
Burn|scald hot water fire|Call if it is large, deep, chemical or electrical, or on the face.|Hold it under cool running water for 20 minutes. No ice, butter or cream.|Take off rings and clothing near it, but nothing stuck to it.|Cover it loosely with cling film. Leave blisters alone.
Hypothermia|cold freezing|Call if they are confused, very drowsy or stop shivering.|Get them indoors and out of wet clothes. Wrap them up, head too.|Give warm drinks if fully awake. No alcohol, no hot water bottle.
Nosebleed|nose blood|Call if it is heavy or lasts over 30 minutes.|Sit and lean forward, not back.|Pinch the soft part of the nose for 10 minutes. Breathe through the mouth.|Still bleeding? Pinch for 10 more, twice at most.`

function row(line) {
  const [name, words, ...steps] = line.split('|')
  const urgent = name[0] === '!'
  const title = name.replace('!', '')
  if (urgent) steps.unshift('**Call emergency services first**, or have someone do it: 112, 911, 999 or 000.')
  const detail = `# ${title}\n\n${steps.map((step, i) => `${i + 1}. ${step}`).join('\n')}\n\n*A reminder, not training. When in doubt, call.*`
  return { title, icon: urgent ? 'phone' : '🩹', keywords: [words], detail, run: () => detail }
}

export default {
  id: 'first-aid',
  title: 'First Aid',
  about: 'Short first aid steps. In an emergency, call emergency services first.',
  icon: '🩹',
  tags: ['Health'],
  items: [
    {
      title: 'First Aid Steps',
      keywords: ['emergency', 'cpr', 'choking', 'burn', 'bleeding', 'stroke', 'heart attack', 'injury'],
      run: () => ({ title: 'First Aid Steps', placeholder: 'What happened?', split: true, empty: 'Not covered here. If it looks serious, call emergency services now.', list: DATA.split('\n').map(row) }),
    },
  ],
}

export const demo = 'first aid steps'
export const tests = [
  { item: 0, rows: 13, first: 'Not breathing, adult CPR', shows: ['1. **Call emergency services first**', '100 to 120 times a minute', 'Gasps don’t count as breathing', '7. Go on until'], then: { pick: 'Burn', shows: ['20 minutes', '1. Call if it is large'], hides: 'Call emergency services first' } },
  { item: 0, type: 'epipen', rows: 1, first: 'Severe allergic reaction', shows: '1. **Call emergency services first**' },
  { item: 0, type: 'tourniquet', rows: 1, first: 'Severe bleeding', shows: 'Note the time' },
  { item: 0, type: 'epinephrine', rows: 1 },
  { item: 0, type: 'broken heart', rows: 0, shows: 'call emergency services now' },
]

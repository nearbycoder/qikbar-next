const IDIOMS =
  'a blessing in disguise:something bad that turns out well|a dime a dozen:very common, worth little|a drop in the bucket:a tiny part of what is needed|a piece of cake:very easy|add insult to injury:make a bad situation worse|at the drop of a hat:at once, without hesitating|back to the drawing board:start again after a failure|bark up the wrong tree:look in the wrong place, blame the wrong person|beat around the bush:avoid the main point|bite off more than you can chew:take on too much|bite the bullet:do something unpleasant that can’t be avoided|break the ice:make people feel at ease when they first meet|burn bridges:end a relationship so that you can’t go back|burn the midnight oil:work late into the night|call it a day:stop working|cost an arm and a leg:be very expensive|cut corners:do a job badly to save time or money|cut to the chase:get to the point|devil’s advocate:someone who argues the other side to test an idea|don’t count your chickens before they hatch:don’t rely on something before it happens|down to the wire:until the last moment|drop the ball:make a mistake by not paying attention|every cloud has a silver lining:there is something good in every bad event|face the music:accept what follows from what you did|get cold feet:become too nervous to go on|get out of hand:become impossible to control|give the benefit of the doubt:believe someone without proof|go the extra mile:do more than is expected|hit the nail on the head:describe something exactly|hit the sack:go to bed|in hot water:in trouble|in the same boat:in the same difficult situation|it takes two to tango:both sides are responsible|jump on the bandwagon:join what is popular|keep your chin up:stay cheerful in a hard time|kill two birds with one stone:solve two problems with one action|let sleeping dogs lie:don’t stir up old trouble|let the cat out of the bag:give away a secret|miss the boat:be too late for a chance|move the goalposts:change the rules halfway through|off the cuff:without preparing|on the ball:alert and quick to act|on the fence:undecided|on the same page:in agreement|once in a blue moon:very rarely|pull someone’s leg:tease someone with a story that isn’t true|put all your eggs in one basket:risk everything on one plan|raining cats and dogs:raining hard|read between the lines:see the meaning that isn’t said|rock the boat:upset a calm situation|see eye to eye:agree|sit tight:wait patiently|spill the beans:give away a secret|steal someone’s thunder:take the attention someone else earned|the ball is in your court:it is your turn to decide|the elephant in the room:a big problem nobody mentions|the last straw:the small thing that makes it too much|the tip of the iceberg:the small visible part of a bigger problem|through thick and thin:in good times and bad|throw in the towel:give up|touch base:talk briefly to stay informed|turn a blind eye:pretend not to notice|under the weather:slightly ill|up in the air:not decided yet|wrap your head around:manage to understand|your guess is as good as mine:I don’t know either'

export default {
  id: 'idioms',
  title: 'English Idioms',
  about: 'What common English idioms mean. Search by the words or by the meaning.',
  icon: 'chat',
  tags: ['Language'],
  items: [
    {
      title: 'English Idioms',
      keywords: ['meaning', 'expression', 'saying', 'phrase', 'figure of speech'],
      run: () => ({
        title: 'Idioms',
        placeholder: 'Idiom or meaning',
        empty: 'No idiom like that in the list',
        list: IDIOMS.split('|').map((line) => {
          const [title, meaning] = line.split(':')
          // ’ is hard to type.
          return { title, subtitle: meaning, icon: 'chat', keywords: [line.replace(/’/g, "'")], copy: `${title}: ${meaning}` }
        }),
      }),
    },
  ],
}

export const demo = 'english idioms'
export const tests = [
  { item: 0, min: 60, then: [{ type: 'cake', rows: 1, shows: 'very easy' }, { enter: true, copies: 'a piece of cake: very easy' }] },
  { item: 0, type: 'secret', rows: 2, shows: ['spill the beans', 'let the cat out of the bag'] },
  { item: 0, type: "someone's leg", rows: 1 },
  { item: 0, type: 'spreadsheet', rows: 0, shows: 'No idiom' },
]

// Groups of words that sound the same, each word with its meaning.
const GROUPS =
  'their=belonging to them,there=in that place,they’re=they are|your=belonging to you,you’re=you are|its=belonging to it,it’s=it is or it has|to=toward; also before a verb,too=also; more than enough,two=the number 2|whose=belonging to whom,who’s=who is or who has|affect=to have an influence on,effect=a result; to bring about|then=at that time; next,than=compared with|accept=to say yes to; to receive,except=not including|principal=most important; head of a school,principle=a rule or belief|complement=something that completes,compliment=a kind remark|stationary=not moving,stationery=paper and envelopes|capital=chief city; money; large letter,capitol=building where lawmakers meet|council=a group that decides,counsel=advice; a lawyer|discreet=careful not to attract attention,discrete=separate|ensure=to make certain,insure=to cover with insurance|elicit=to draw out,illicit=not allowed|cite=to quote as a source,site=a place,sight=something seen|here=in this place,hear=to notice a sound|know=to have learned,no=not yes|new=not old,knew=past of know|right=correct; not left,write=to put into words,rite=a ceremony|by=next to; made with,buy=to get for money,bye=goodbye|week=seven days,weak=not strong|weather=sun; rain or snow,whether=if|where=in what place,wear=to have on; to damage by use,ware=goods of one kind|piece=a part,peace=no war|plain=simple; flat land,plane=aircraft; flat surface|brake=to slow down,break=to come apart; a pause|passed=past of pass,past=time gone by; beyond|led=past of lead,lead=a soft gray metal|allowed=permitted,aloud=so that others can hear|bare=without cover,bear=to carry or stand; the animal|flour=ground grain,flower=part of a plant|hole=an opening,whole=complete|hour=sixty minutes,our=belonging to us|mail=post,male=not female|meat=food from animals,meet=to come together|one=the number 1,won=past of win|pair=two together,pear=a fruit,pare=to peel or cut down|peak=the top,peek=a quick look,pique=to stir interest; hurt pride|poor=without money,pour=to let flow,pore=to read closely; a tiny opening|rain=water from clouds,reign=to rule as king or queen,rein=a strap to steer a horse|role=a part someone plays,roll=to turn over; a list|sale=when things are sold,sail=to travel by wind|scent=a smell,sent=past of send,cent=a hundredth of a dollar|steal=to take what isn’t yours,steel=a metal|tail=back end of an animal,tale=a story|threw=past of throw,through=from one side to the other|waist=middle of the body,waste=to use badly; trash|wait=to stay until,weight=how heavy something is|wave=moving water; to move a hand,waive=to give up a right|aisle=path between seats,isle=a small island,I’ll=I will|altar=table in a church,alter=to change|cereal=breakfast grain,serial=in a series|coarse=rough,course=a class; a path; part of a meal|die=to stop living,dye=to color|heal=to get well,heel=back of the foot,he’ll=he will|knight=a warrior on horseback,night=when it is dark|loan=money lent,lone=single'

const list = GROUPS.split('|').flatMap((group) => {
  const words = group.split(',').map((w) => w.split('='))
  const section = words.map(([w]) => w).join(' / ')
  return words.map(([title, meaning]) => ({
    title,
    subtitle: meaning,
    section,
    icon: 'volume',
    // One word finds its whole group, with a straight apostrophe too.
    keywords: [section, section.replace(/’/g, "'")],
    copy: title,
  }))
})

export default {
  id: 'homophones',
  title: 'Homophones',
  about: 'Tell apart words that sound alike, such as their, there and they’re.',
  icon: 'volume',
  tags: ['Language'],
  items: [
    {
      title: 'Homophones',
      keywords: ['their there', 'your youre', 'its', 'affect effect', 'confused words', 'grammar', 'spelling'],
      run: () => ({ title: 'Homophones', placeholder: 'Word', empty: 'That word is not in the list', list }),
    },
  ],
}

export const demo = 'homophones'
export const tests = [
  { item: 0, min: 120, then: [{ type: "they're", rows: 3, first: 'their', shows: ['belonging to them', 'their / there / they’re'] }, { pick: 'they’re', copies: 'they’re' }] },
  { item: 0, type: 'complement', rows: 2, shows: ['a kind remark', 'something that completes'] },
  { item: 0, type: 'banana', rows: 0, shows: 'not in the list' },
]

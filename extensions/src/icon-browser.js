// Every icon name, followed by other words for it.
const ICONS =
  'alert warning danger,archive box store,arrow-down,arrow-right,arrow-up,at email mention,atom science physics,back left return,bell notification alarm,bolt lightning fast power,book read docs manual,bookmark save favorite,braces json css object,briefcase work job business,bug debug error issue,building company office city,calculator math sum,calendar date event schedule,camera photo,car drive vehicle,card credit payment,cart shop buy basket,chart graph stats analytics,chat message comment talk,check done yes ok tick,chevron next expand,clock time hour,cloud weather hosting,code developer html,coffee break cafe,command mac cmd,compass explore navigate,convert swap exchange,copy duplicate clipboard,cpu chip processor,crown premium king,database sql data,dice random luck,dollar money price currency,download save get,drop water liquid,edit pencil write change,external new tab open,eye view show preview,eye-off hide private,file page document,filter funnel narrow,fire hot trending popular,flag report country,flask test lab experiment,folder directory,food eat restaurant,game controller play,gift present reward,git branch merge version,globe world web earth,grid layout tiles,hash number channel,heart love like health,help question support,history recent past,home house start,image picture photo,inbox mail tray,info about details,key password access,keyboard type shortcut,language translate,layers stack levels,leaf nature plant eco,link url chain,list items bullets,lock secure private closed,logout sign out exit leave,mail email envelope letter,map location route,menu hamburger lines,mic microphone voice record,minus remove less,monitor screen desktop display,moon dark night,more dots options,music song note audio,news article newspaper,package box npm parcel,palette color design art,pause hold,percent discount sale,phone mobile smartphone,pin keep attach,place location marker address,plane travel flight,play start run,plus add new create,printer print paper,puzzle plugin extension,qr scan,quote citation,refresh reload sync again,robot bot ai automation,rocket launch ship deploy,ruler measure size,save disk store,scale balance law compare,school education learn,search find magnifier,send submit,server host backend,settings sliders preferences,share social,shield security safe protection,smile emoji happy face,sparkles ai magic new,star favorite rating,stop end square,sun light day bright,table spreadsheet rows,tag label category,target goal focus aim,terminal shell console,text type font,thermometer temperature,trash delete remove bin,trophy win award,undo revert,unlock open,upload send file,user person account profile,users people team group,video movie film,volume sound speaker,wallet money,wifi network internet,wrench tool fix repair,x close cancel'

export default {
  id: 'icon-browser',
  title: 'Qikbar Icons',
  about: 'Find a built-in Qikbar icon for your own commands and copy its name.',
  icon: 'smile',
  tags: ['Design'],
  items: [
    {
      title: 'Browse Qikbar Icons',
      keywords: ['icon names', 'built-in', 'symbols', 'glyphs', 'svg', 'commands'],
      run: () => ({
        title: 'Qikbar Icons',
        placeholder: 'trash, money, settings…',
        empty: 'No built-in icon for that. Any emoji, image URL or SVG works too.',
        columns: 7,
        grid: ICONS.split(',').map((line) => {
          const [title, ...keywords] = line.split(' ')
          return { title, icon: title, keywords, copy: title }
        }),
      }),
    },
  ],
}

export const demo = 'qikbar icons'
export const tests = [
  // The test bar refuses unknown icon names, so this also proves that every name exists.
  { item: 0, preview: true, rows: 135, first: 'alert', then: { pick: 'trash', copies: 'trash' } },
  { item: 0, type: 'delete', rows: 1, first: 'trash' },
  { item: 0, type: 'sign out', first: 'logout' },
  { item: 0, type: 'dinosaur', rows: 0, shows: 'No built-in icon' },
]

const PHRASES =
  'a posteriori:from what comes after; known from experience|a priori:from what comes before; known without experience|ad hoc:for this; made for one purpose|ad hominem:at the person, not the argument|ad infinitum:without end|ad nauseam:until it makes you sick|alea iacta est:the die is cast; there is no way back|alma mater:nourishing mother; the school you went to|alter ego:another self|amor fati:love of one’s fate|ars longa, vita brevis:art is long, life is short|aurea mediocritas:the golden mean|bona fide:in good faith; genuine|carpe diem:seize the day|casus belli:a reason for war|ceteris paribus:other things being equal|cogito, ergo sum:I think, therefore I am|compos mentis:of sound mind|cui bono:who benefits?|cum laude:with praise|curriculum vitae:the course of a life|de facto:in fact, if not by law|de jure:by law|dura lex, sed lex:the law is harsh, but it is the law|e pluribus unum:out of many, one|ergo:therefore|errare humanum est:to err is human|et alii (et al.):and others|et cetera (etc.):and the rest|ex cathedra:from the chair; with full authority|ex libris:from the books of|ex nihilo:out of nothing|ex post facto:after the fact|exempli gratia (e.g.):for example|festina lente:make haste slowly|habeas corpus:you shall have the body; the right to be brought before a court|homo homini lupus:man is a wolf to man|honoris causa:as an honor|ibidem (ibid.):in the same place|id est (i.e.):that is|in absentia:while absent|in medias res:into the middle of things|in situ:in its place|in vino veritas:in wine there is truth|in vitro:in glass; outside a living body|inter alia:among other things|ipso facto:by that very fact|magnum opus:a great work|mea culpa:my fault|memento mori:remember that you will die|mens sana in corpore sano:a healthy mind in a healthy body|modus operandi:a way of working|mutatis mutandis:with the changes that are needed|non sequitur:it does not follow|nota bene (n.b.):note well|panem et circenses:bread and circuses|pars pro toto:a part for the whole|per aspera ad astra:through hardship to the stars|per capita:for each person|per se:in itself|persona non grata:an unwelcome person|post mortem:after death|post scriptum (p.s.):written after|prima facie:at first sight|pro bono:for the good; without pay|pro forma:for form’s sake|quid pro quo:something for something|quo vadis?:where are you going?|quod erat demonstrandum (q.e.d.):which was to be shown|requiescat in pace (r.i.p.):may he or she rest in peace|sapere aude:dare to know|semper fidelis:always faithful|si vis pacem, para bellum:if you want peace, prepare for war|sic:thus; written like that in the original|sine qua non:without which not; a condition you can’t do without|status quo:the way things are|sub rosa:under the rose; in secret|sui generis:of its own kind|summa cum laude:with the highest praise|tabula rasa:a clean slate|tempus fugit:time flies|terra incognita:unknown land|vade mecum:go with me; a handbook|veni, vidi, vici:I came, I saw, I conquered|verbatim:word for word|vice versa:the other way round|videlicet (viz.):namely|vox populi:the voice of the people'

export default {
  id: 'latin-phrases',
  title: 'Latin Phrases',
  about: 'What Latin phrases and abbreviations such as e.g. and i.e. mean.',
  icon: 'book',
  tags: ['Language'],
  items: [
    {
      title: 'Latin Phrases',
      keywords: ['meaning', 'quote', 'motto', 'abbreviation', 'latin words', 'carpe diem'],
      run: () => ({
        title: 'Latin Phrases',
        placeholder: 'Latin or English',
        empty: 'No phrase like that in the list',
        list: PHRASES.split('|').map((line) => {
          const [title, meaning] = line.split(':')
          return { title, subtitle: meaning, icon: 'book', copy: title.replace(/ \(.+/, ''), actions: [{ title: 'Copy With Meaning', icon: 'copy', run: () => ({ copy: `${title}: ${meaning}` }) }] }
        }),
      }),
    },
  ],
}

export const demo = 'latin phrases'
export const tests = [
  { item: 0, min: 80, first: 'a posteriori', then: [{ type: 'seize', rows: 1, first: 'carpe diem' }, { enter: true, copies: 'carpe diem' }] },
  { item: 0, type: 'i.e.', first: 'id est (i.e.)', shows: 'that is', then: { action: 'Meaning', copies: 'id est (i.e.): that is' } },
  { item: 0, type: 'de jure', rows: 1 },
  { item: 0, type: 'lorem', rows: 0, shows: 'No phrase' },
]

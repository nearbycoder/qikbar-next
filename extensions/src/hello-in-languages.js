// Language code, greeting, and how to read it.
const HELLO =
  'sq Përshëndetje|am ሰላም (selam)|ar مرحبا (marhaba)|hy Բարև (barev)|az Salam|eu Kaixo|be Прывітанне (pryvitannie)|bn নমস্কার (nomoshkar)|bs Zdravo|bg Здравейте (zdraveyte)|ca Hola|zh 你好 (nǐ hǎo)|hr Bok|cs Ahoj|da Hej|nl Hallo|en Hello|eo Saluton|et Tere|fil Kumusta|fi Hei|fr Bonjour|gl Ola|ka გამარჯობა (gamarjoba)|de Hallo|el Γεια σας (yia sas)|gu નમસ્તે (namaste)|ha Sannu|haw Aloha|he שלום (shalom)|hi नमस्ते (namaste)|hu Szia|is Halló|id Halo|ga Dia duit|it Ciao|ja こんにちは (konnichiwa)|kk Сәлем (sälem)|km សួស្តី (suostei)|ko 안녕하세요 (annyeonghaseyo)|lo ສະບາຍດີ (sabaidi)|lv Sveiki|lt Labas|mk Здраво (zdravo)|ms Helo|mi Kia ora|mn Сайн байна уу (sain baina uu)|ne नमस्ते (namaste)|no Hei|fa سلام (salâm)|pl Cześć|pt Olá|pa ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ (sat sri akal)|ro Salut|ru Здравствуйте (zdravstvuyte)|sm Talofa|sr Здраво (zdravo)|sk Ahoj|sl Živjo|es Hola|sw Jambo|sv Hej|ta வணக்கம் (vanakkam)|te నమస్కారం (namaskaram)|th สวัสดี (sawatdi)|tr Merhaba|uk Привіт (pryvit)|ur السلام علیکم (assalamu alaikum)|uz Salom|vi Xin chào|cy Helo|xh Molo|zu Sawubona'

export default {
  id: 'hello-in-languages',
  title: 'Hello in Many Languages',
  about: 'Say hello in 73 languages, with a way to read the ones in other scripts.',
  icon: 'globe',
  tags: ['Language'],
  items: [
    {
      title: 'Hello in Many Languages',
      keywords: ['greeting', 'hi', 'translate', 'bonjour', 'hola', 'welcome'],
      run() {
        const names = new Intl.DisplayNames('en', { type: 'language' })
        return {
          title: 'Hello',
          placeholder: 'Language or greeting',
          empty: 'That language is not in the list',
          list: HELLO.split('|').map((line) => {
            const [, code, text, read = ''] = line.match(/^(\S+) ([^(]+?)(?: \((.+)\))?$/)
            const name = names.of(code)
            return { id: code, title: text, subtitle: read, hint: name, icon: 'chat', keywords: [name, code], copy: text }
          }).sort((a, b) => a.hint.localeCompare(b.hint)),
        }
      },
    },
  ],
}

export const demo = 'hello in many languages'
export const tests = [
  { item: 0, rows: 73, first: 'Përshëndetje', then: [{ type: 'korean', rows: 1, shows: 'annyeonghaseyo' }, { enter: true, copies: '안녕하세요' }] },
  { item: 0, type: 'hola', rows: 2, shows: ['Catalan', 'Spanish'] },
  { item: 0, type: 'zdravo', rows: 3, shows: ['Bosnian', 'Macedonian', 'Serbian'] },
  { item: 0, type: 'swahili', first: 'Jambo' },
  { item: 0, type: 'klingon', rows: 0, shows: 'not in the list' },
]

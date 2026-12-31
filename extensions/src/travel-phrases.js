const LANGUAGES = { Spanish: 'es', French: 'fr', German: 'de', Italian: 'it', Portuguese: 'pt', Dutch: 'nl', Japanese: 'ja' }
// English, then one translation for each language above.
const PHRASES =
  'Hello=Hola=Bonjour=Guten Tag=Buongiorno=Olá=Hallo=こんにちは (konnichiwa)|Goodbye=Adiós=Au revoir=Auf Wiedersehen=Arrivederci=Adeus=Tot ziens=さようなら (sayounara)|Please=Por favor=S’il vous plaît=Bitte=Per favore=Por favor=Alstublieft=お願いします (onegai shimasu)|Thank you=Gracias=Merci=Danke=Grazie=Obrigado (a woman says: obrigada)=Dank u wel=ありがとうございます (arigatou gozaimasu)|Yes=Sí=Oui=Ja=Sì=Sim=Ja=はい (hai)|No=No=Non=Nein=No=Não=Nee=いいえ (iie)|Excuse me=Disculpe=Excusez-moi=Entschuldigung=Mi scusi=Com licença=Pardon=すみません (sumimasen)|I’m sorry=Lo siento=Je suis désolé (a woman writes: désolée)=Es tut mir leid=Mi dispiace=Desculpe=Het spijt me=ごめんなさい (gomen nasai)|I don’t understand=No entiendo=Je ne comprends pas=Ich verstehe nicht=Non capisco=Não entendo=Ik begrijp het niet=わかりません (wakarimasen)|Do you speak English?=¿Habla inglés?=Parlez-vous anglais ?=Sprechen Sie Englisch?=Parla inglese?=Fala inglês?=Spreekt u Engels?=英語を話せますか (eigo o hanasemasu ka)|How much is it?=¿Cuánto cuesta?=Combien ça coûte ?=Wie viel kostet das?=Quanto costa?=Quanto custa?=Hoeveel kost het?=いくらですか (ikura desu ka)|Where is the toilet?=¿Dónde está el baño?=Où sont les toilettes ?=Wo ist die Toilette?=Dov’è il bagno?=Onde fica o banheiro? (in Portugal: a casa de banho)=Waar is het toilet?=トイレはどこですか (toire wa doko desu ka)|A table for two, please=Una mesa para dos, por favor=Une table pour deux, s’il vous plaît=Einen Tisch für zwei, bitte=Un tavolo per due, per favore=Uma mesa para dois, por favor=Een tafel voor twee, alstublieft=二人です (futari desu)|The bill, please=La cuenta, por favor=L’addition, s’il vous plaît=Die Rechnung, bitte=Il conto, per favore=A conta, por favor=De rekening, alstublieft=お会計をお願いします (okaikei o onegai shimasu)|I’m allergic to …=Soy alérgico a … (a woman says: alérgica)=Je suis allergique à …=Ich bin allergisch gegen …=Sono allergico a … (a woman says: allergica)=Sou alérgico a … (a woman says: alérgica)=Ik ben allergisch voor …=私は…アレルギーです (watashi wa … arerugii desu)|Cheers!=¡Salud!=Santé !=Prost!=Salute!=Saúde!=Proost!=乾杯！ (kanpai)|I need a doctor=Necesito un médico=J’ai besoin d’un médecin=Ich brauche einen Arzt=Ho bisogno di un medico=Preciso de um médico=Ik heb een dokter nodig=医者が必要です (isha ga hitsuyou desu)|Call the police=Llame a la policía=Appelez la police=Rufen Sie die Polizei=Chiami la polizia=Chame a polícia=Bel de politie=警察を呼んでください (keisatsu o yonde kudasai)|Help!=¡Ayuda!=Au secours !=Hilfe!=Aiuto!=Socorro!=Help!=助けて！ (tasukete)'

const rows = () =>
  PHRASES.split('|').flatMap((line) => {
    const [english, ...all] = line.split('=')
    return Object.entries(LANGUAGES).map(([language, lang], i) => {
      const [text, note] = all[i].split(/ \(|\)/)
      return {
        id: lang + english,
        title: text,
        subtitle: note ?? '',
        hint: language,
        section: english,
        icon: 'chat',
        keywords: [english.replace(/’/g, "'"), language],
        copy: text,
        actions: [{
          title: 'Say It',
          icon: 'volume',
          run() {
            if (!window.speechSynthesis) throw new Error('This browser can’t speak')
            speechSynthesis.cancel()
            speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(text), { lang, rate: 0.8 }))
            return false
          },
        }],
      }
    })
  })

export default {
  id: 'travel-phrases',
  title: 'Travel Phrases',
  about: 'Useful phrases in seven languages, to copy or hear spoken.',
  icon: 'plane',
  tags: ['Language'],
  items: [
    {
      title: 'Travel Phrases',
      keywords: ['translate', 'spanish', 'french', 'german', 'italian', 'portuguese', 'dutch', 'japanese', 'thank you', 'phrasebook'],
      run: () => ({ title: 'Travel Phrases', placeholder: 'Phrase and language, such as “thank you french”', empty: 'No such phrase. Try “bill” or “toilet”.', list: rows() }),
    },
  ],
}

export const demo = 'travel phrases'
export const tests = [
  { item: 0, rows: 133, first: 'Hola', then: [{ type: 'thank you french', rows: 1 }, { enter: true, copies: 'Merci' }] },
  { item: 0, type: 'bill japanese', first: 'お会計をお願いします', shows: 'okaikei o onegai shimasu' },
  { item: 0, type: "don't understand", rows: 7 },
  { item: 0, action: 'Say It', fails: 'can’t speak' },
  {
    before({ window }) {
      window.SpeechSynthesisUtterance = function (text) { this.text = text }
      window.speechSynthesis = { cancel() {}, speak(u) { window.document.title = `${u.lang} ${u.text}` } }
    },
    item: 0,
    type: 'help german',
    action: 'Say It',
    check: ({ document }) => document.title === 'de Hilfe!',
  },
  { item: 0, type: 'allergic spanish', rows: 1, first: 'Soy alérgico a …', shows: 'a woman says: alérgica' },
  { item: 0, type: 'spreadsheet', rows: 0, shows: 'No such phrase' },
]

// Symbol, name if it is not a plain letter, words that have the sound. British where it differs, American marked.
const CONSONANTS =
  'p::pen, happy|b::bad, rubber|t::tea, better|d::did, ladder|k::cat, back, school|ɡ::got, bigger|tʃ:ch:church, nature|dʒ:j:judge, age|f::fall, photo|v::van, of|θ:theta, unvoiced th:thin, bath|ð:eth, voiced th:this, mother|s::see, city|z::zoo, rose|ʃ:esh, sh:shoe, nation|ʒ:ezh, zh:pleasure, vision|h::hat, ahead|m::man, summer|n::no, know|ŋ:eng, ng:sing, think|l::leg, bell|ɹ:turned r, r:red, very|j:y:yes, use|w::wet, queen|ɾ:tap, flap:water, ladder (American)|ʔ:glottal stop:uh-oh, the break in the middle'
const VOWELS =
  'ɪ:small capital i:sit, gym|e:e:bed, head|æ:ash:cat, bad|ɒ:turned script a:hot, what (British)|ʌ:wedge, turned v:cup, love|ʊ:horseshoe u:foot, put|ə:schwa:about, sofa|iː:long i:see, team|ɑː:long a:father, car|ɔː:open o:thought, law|uː:long u:blue, food|ɜː:reversed open e:bird, nurse|eɪ::day, face|aɪ::my, price|ɔɪ::boy, choice|aʊ::now, mouth|əʊ:oʊ in American:go, home|ɪə::near, here (British)|eə::hair, square (British)|ʊə::pure, tour (British)|ɚ:r-colored schwa:letter, doctor (American)|ɝ:r-colored:bird, nurse (American)'
const MARKS = 'ˈ:primary stress:before the strongest syllable: /əˈbaʊt/|ˌ:secondary stress:before a weaker stressed syllable: /ˌɪnfəˈmeɪʃən/|ː:length mark:after a long sound|.:syllable break:between syllables'

const rows = Object.entries({ Vowels: VOWELS, Consonants: CONSONANTS, Marks: MARKS }).flatMap(([section, all]) =>
  all.split('|').map((line) => {
    const [, symbol, name, words] = line.match(/(.+?):(.*?):(.+)/)
    return { id: section + symbol, title: symbol, subtitle: words, hint: name, section, icon: 'volume', keywords: [name], copy: symbol }
  }),
)

export default {
  id: 'phonetic-ipa',
  title: 'IPA Symbols',
  about: 'Find and copy the phonetic symbols of English by sound, name or example word.',
  icon: 'volume',
  tags: ['Language'],
  items: [
    {
      title: 'IPA Symbols',
      keywords: ['phonetic alphabet', 'pronunciation', 'schwa', 'transcription', 'linguistics', 'sounds'],
      run: () => ({ title: 'IPA', placeholder: 'Sound, name or word, such as “th” or “schwa”', empty: 'No symbol for that. Try a sound such as “sh”.', list: rows }),
    },
  ],
}

export const demo = 'ipa symbols'
export const tests = [
  { item: 0, rows: 52, first: 'ɪ', shows: ['Consonants', 'Marks', 'before the strongest syllable: /əˈbaʊt/'] },
  { item: 0, type: 'schwa', rows: 2, first: 'ə', then: { enter: true, copies: 'ə' } },
  { item: 0, type: 'thin', shows: 'theta, unvoiced th', then: { pick: 'θ', copies: 'θ' } },
  { item: 0, type: 'click', rows: 0, shows: 'No symbol' },
]

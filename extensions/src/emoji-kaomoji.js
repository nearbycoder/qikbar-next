// Words for a feeling, then the faces for it, with tabs between them.
const FACES = `shrug dunno whatever	¯\\_(ツ)_/¯	┐(￣ヘ￣)┌	ʅ(°_°)ʃ
table flip angry rage	(╯°□°)╯︵ ┻━┻	(ノಠ益ಠ)ノ彡┻━┻
table back calm	┬─┬ノ( º _ ºノ)
happy joy smile	(◕‿◕)	(^_^)	(＾▽＾)	(｡◕‿◕｡)	ヽ(・∀・)ﾉ
excited yay hooray celebrate	\\(^o^)/	٩(◕‿◕)۶	＼(＾▽＾)／	(☆▽☆)
love heart	(♥‿♥)	(´｡• ᵕ •｡) ♡	(♡˙︶˙♡)
kiss	(˘³˘)♥	(っ˘з(˘⌣˘ )
hug cuddle	(づ｡◕‿‿◕｡)づ	(っ◕‿◕)っ	(⊃｡•́‿•̀｡)⊃
sad unhappy	(◞‸◟)	(︶︹︺)	(｡•́︿•̀｡)
cry tears sob	(T_T)	(ಥ﹏ಥ)	(╥﹏╥)
angry mad	(ಠ益ಠ)	(｀皿´)	(╬ Ò﹏Ó)
disapprove look stare	ಠ_ಠ	(¬_¬)	(눈_눈)
facepalm sigh	(－‸ლ)	(＞﹏＜)
cool sunglasses	(⌐■_■)	(•_•) ( •_•)>⌐■-■ (⌐■_■)
surprised shock wow	(⊙_⊙)	(°o°)	Σ(°△°|||)
confused what huh	(⊙_☉)	(・_・ヾ
wink flirt	(^_~)	(・ω<)	( ͡~ ͜ʖ ͡°)
lenny smirk	( ͡° ͜ʖ ͡°)
shy blush embarrassed	(⁄ ⁄•⁄ω⁄•⁄ ⁄)	(〃ω〃)
nervous sweat oops	(・_・;)	(^_^;)
sleep tired zzz	(-_-) zzz	(=_=)
hello hi wave bye	(・∀・)ノ	ヾ(＾∇＾)
thanks bow please sorry	m(_ _)m	<(_ _)>
fight punch strong	(ง'̀-'́)ง	ᕦ(ò_óˇ)ᕤ
run away escape	ε=ε=ε=┌(;*´Д)ﾉ
magic sparkle	(ﾉ◕ヮ◕)ﾉ*:･ﾟ✧	(∩｀-´)⊃━☆ﾟ.*･｡ﾟ
dance party music	♪(┌・。・)┌	♪┏(・o･)┛♪
finger guns point	(☞ﾟヮﾟ)☞	☜(ﾟヮﾟ☜)
thumbs up good yes	d(^_^)	(๑•̀ㅂ•́)و✧
write note	φ(．．)
yum tasty eat	(っ˘ڡ˘ς)
cat meow	(=^･ω･^=)	ฅ^•ﻌ•^ฅ
bear	ʕ•ᴥ•ʔ	ʕっ•ᴥ•ʔっ
dog puppy	U・ᴥ・U	▼・ᴥ・▼
rabbit bunny	／(・ x ・)＼
fish	<゜)))彡
pig	(´・(oo)・｀)`

export default {
  id: 'emoji-kaomoji',
  title: 'Kaomoji',
  about: 'Copy a Japanese text face such as a shrug, a table flip or a bear.',
  icon: 'smile',
  tags: ['Fun'],
  items: [
    {
      title: 'Find Kaomoji',
      keywords: ['emoticon', 'text face', 'japanese', 'shrug', 'table flip', 'lenny', 'ascii'],
      run: () => ({
        title: 'Kaomoji',
        placeholder: 'shrug, happy, cat…',
        empty: 'No face for that. Try happy, sad, angry or bear.',
        list: FACES.split('\n').flatMap((line) => {
          const [words, ...faces] = line.split('\t')
          return faces.map((title) => ({ title, hint: words, keywords: [words], copy: title }))
        }),
      }),
    },
  ],
}

export const demo = 'find kaomoji'
export const tests = [
  { item: 0, min: 70, first: '¯\\_(ツ)_/¯', then: { pick: 0, copies: '¯\\_(ツ)_/¯' } },
  { item: 0, type: 'table flip', rows: 2, then: { pick: 0, copies: '(╯°□°)╯︵ ┻━┻' } },
  { item: 0, type: 'yay', shows: '\\(^o^)/' },
  { item: 0, type: 'meow', rows: 2 },
  { item: 0, type: 'invoice', rows: 0, shows: 'No face for that' },
]

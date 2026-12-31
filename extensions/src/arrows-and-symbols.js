const SYMBOLS =
  'left arrow←right arrow→up arrow↑down arrow↓left right arrow↔up down arrow↕up left arrow↖up right arrow external↗down right arrow↘down left arrow↙double left arrow⇐double right arrow implies⇒double left right arrow if and only if iff⇔maps to arrow↦enter return arrow↵hook left arrow back↩hook right arrow↪clockwise arrow redo↻counterclockwise arrow undo↺long right arrow⟶long left arrow⟵heavy right arrow➜tab key arrow⇥swap arrows⇄dashed right arrow⇢' +
  'dot middle interpunct·bullet•white bullet◦triangle bullet‣ellipsis dots…en dash–em dash—section sign paragraph§pilcrow paragraph¶dagger†double dagger‡reference mark note※per mille‰degree temperature°prime minutes feet′double prime seconds inches″numero number№left guillemet quote«right guillemet quote»left single guillemet quote‹right single guillemet quote›low quote german„inverted question¿inverted exclamation¡' +
  'copyright©registered®trademark tm™sound recording copyright℗euro€pound sterling£yen yuan¥cent¢indian rupee₹won₩bitcoin₿ruble₽turkish lira₺currency sign¤' +
  'plus minus±times multiply×divide÷minus−not equal≠almost equal approximately≈identical equivalent≡less or equal≤greater or equal≥infinity∞square root√cube root∛sum sigma∑product∏integral∫partial derivative∂nabla gradient∇increment delta∆proportional∝empty set∅element of in∈not element of∉subset⊂superset⊃subset or equal⊆union∪intersection∩logical and∧logical or∨not negation¬for all∀there exists∃therefore∴because∵angle∠perpendicular⊥parallel∥tensor product⊗direct sum xor⊕function f hook florinƒmicroµ' +
  'half fraction½third fraction⅓two thirds fraction⅔quarter fraction¼three quarters fraction¾fifth fraction⅕eighth fraction⅛superscript zero⁰superscript one¹superscript two squared²superscript three cubed³superscript minus⁻superscript nⁿ' +
  'subscript zero₀subscript one₁subscript two₂subscript three₃check mark tick✓heavy check mark tick✔ballot cross x✗multiplication cross close✕empty box checkbox☐checked box checkbox☑crossed box checkbox☒black star★white star☆heart♥white heart♡spade♠club♣diamond suit♦' +
  'black square■white square□black circle●white circle○black diamond◆white diamond◇triangle up▲triangle right play▶triangle down▼triangle left◀small triangle right▸small triangle down▾lozenge◊bullseye target◎asterisk star operator∗asterism⁂command key mac⌘option key mac⌥shift key⇧control key mac⌃escape key⎋delete backspace key⌫caps lock key⇪power⏻space key visible␣music note♪music notes beamed♫female♀male♂sun☀cloud☁umbrella☂snowflake❄phone☎envelope mail✉pencil✎scissors✂warning⚠lightning high voltage⚡recycling♻gear settings⚙anchor⚓flag⚑peace☮yin yang☯'

export default {
  id: 'arrows-and-symbols',
  title: 'Arrows and Symbols',
  about: 'Pick arrows, math signs, currencies, fractions and other symbols from a grid.',
  icon: 'grid',
  tags: ['Text'],
  items: [
    {
      title: 'Pick a Symbol',
      keywords: ['arrow', 'special characters', 'math', 'currency', 'fraction', 'check mark', 'bullet', 'copyright', 'dash'],
      run: () => ({
        title: 'Symbols',
        placeholder: 'Find a symbol',
        empty: 'No symbol by that name',
        columns: 8,
        grid: [...SYMBOLS.matchAll(/([a-z ]+)([^a-z ])/gu)].map(([, words, icon]) => ({ id: icon, title: words, icon, copy: icon })),
      }),
    },
  ],
}

export const demo = 'pick symbol'
export const tests = /* @__PURE__ */ (() => [
  { item: 0, min: 180, then: [{ type: 'not equal', rows: 1 }, { enter: true, copies: '≠' }] },
  { item: 0, type: 'arrow right', min: 5, first: 'right arrow' },
  { item: 0, type: 'checkbox', rows: 3, then: { pick: 'checked box', copies: '☑' } },
  { item: 0, type: 'spaceship', rows: 0, shows: 'No symbol by that name' },
])()

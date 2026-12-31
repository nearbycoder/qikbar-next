// ECO code and name, moves, idea.
const OPENINGS =
  'C50 Italian Game;e4 e5 Nf3 Nc6 Bc4;quick development, aims at f7|C50 Giuoco Piano;e4 e5 Nf3 Nc6 Bc4 Bc5;calm center, then c3 and d4|C55 Two Knights Defense;e4 e5 Nf3 Nc6 Bc4 Nf6;Black attacks e4 at once|C51 Evans Gambit;e4 e5 Nf3 Nc6 Bc4 Bc5 b4;a pawn for a fast center|C60 Ruy Lopez;e4 e5 Nf3 Nc6 Bb5;the Spanish: pressure on the knight that guards e5|C65 Ruy Lopez: Berlin;e4 e5 Nf3 Nc6 Bb5 Nf6;solid, often an early endgame|C70 Ruy Lopez: Morphy;e4 e5 Nf3 Nc6 Bb5 a6;asks the bishop where it goes|C44 Scotch Game;e4 e5 Nf3 Nc6 d4;opens the center early|C47 Four Knights Game;e4 e5 Nf3 Nc6 Nc3 Nf6;simple and symmetrical|C42 Petrov’s Defense;e4 e5 Nf3 Nf6;solid counterattack on e4|C41 Philidor Defense;e4 e5 Nf3 d6;solid but passive|C25 Vienna Game;e4 e5 Nc3;keeps f4 possible|C30 King’s Gambit;e4 e5 f4;a pawn for an open f-file|C23 Bishop’s Opening;e4 e5 Bc4;flexible, avoids the Petrov|C21 Center Game;e4 e5 d4 exd4 Qxd4;early queen, easy play for Black|C21 Danish Gambit;e4 e5 d4 exd4 c3;pawns for open lines|B20 Sicilian Defense;e4 c5;unbalanced fight for the center|B90 Sicilian: Najdorf;e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6;flexible and sharp|B70 Sicilian: Dragon;e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6;bishop on the long diagonal|B22 Sicilian: Alapin;e4 c5 c3;prepares d4|C00 French Defense;e4 e6;solid, then strikes with d5|B10 Caro-Kann Defense;e4 c6;solid, keeps the bishop free|B01 Scandinavian Defense;e4 d5;challenges e4 at once|B07 Pirc Defense;e4 d6 d4 Nf6 Nc3 g6;lets White build, then attacks the center|B06 Modern Defense;e4 g6;bishop first, center later|B02 Alekhine Defense;e4 Nf6;tempts the pawns forward|D06 Queen’s Gambit;d4 d5 c4;offers a wing pawn for the center|D20 Queen’s Gambit Accepted;d4 d5 c4 dxc4;takes, and gives it back in time|D30 Queen’s Gambit Declined;d4 d5 c4 e6;classical and solid|D10 Slav Defense;d4 d5 c4 c6;holds d5 and keeps the bishop free|D00 London System;d4 d5 Bf4;the same easy setup against most replies|E61 King’s Indian Defense;d4 Nf6 c4 g6 Nc3;attacks the center later, then the king|D80 Grünfeld Defense;d4 Nf6 c4 g6 Nc3 d5;gives up the center to attack it|E20 Nimzo-Indian Defense;d4 Nf6 c4 e6 Nc3 Bb4;pins the knight, controls e4|E12 Queen’s Indian Defense;d4 Nf6 c4 e6 Nf3 b6;bishop on the long diagonal|E00 Catalan Opening;d4 Nf6 c4 e6 g3;long pressure from g2|A56 Benoni Defense;d4 Nf6 c4 c5;unbalanced, play on the queen’s side|A57 Benko Gambit;d4 Nf6 c4 c5 d5 b5;a pawn for open files|A51 Budapest Defense;d4 Nf6 c4 e5;an early surprise|A80 Dutch Defense;d4 f5;fights for e4, loosens the king|A10 English Opening;c4;controls d5 from the side|A09 Réti Opening;Nf3 d5 c4;attacks the center from the side|A07 King’s Indian Attack;Nf3 d5 g3;a setup that fits most replies|A02 Bird Opening;f4;controls e5, loosens the king'

/** "e4 e5 Nf3" as "1. e4 e5 2. Nf3". */
const pgn = (moves) => moves.split(' ').map((m, i) => (i % 2 ? m : `${i / 2 + 1}. ${m}`)).join(' ')

export default {
  id: 'chess-openings',
  title: 'Chess Openings',
  about: 'Find a chess opening by name or by its first moves, and try it on a board.',
  icon: '♟️',
  tags: ['Knowledge'],
  items: [
    {
      title: 'Chess Openings',
      keywords: ['eco', 'moves', 'sicilian', 'queen’s gambit', 'gambit', 'defense', 'lichess'],
      run: () => ({
        title: 'Chess Openings',
        placeholder: 'Name, or moves such as e4 c5',
        empty: 'No opening like that in the list',
        wait: 0,
        list(query) {
          // Move numbers, accents and British spelling don't matter.
          const plain = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/’/g, "'").replace('defence', 'defense')
          const q = plain(query.trim()).replace(/\d+\.+\s*/g, '').replace(/ +/g, ' ')
          const typed = /^[a-h][1-8]\b|^n[a-h][1-8]\b/.test(q)
          return OPENINGS.split('|')
            .map((line) => line.split(';'))
            .filter(([name, moves, idea]) => (typed ? moves.toLowerCase().startsWith(q) : q.split(' ').every((w) => plain(`${name} ${idea}`).includes(w))))
            .map(([name, moves, idea]) => ({
              title: name.slice(4),
              subtitle: `${pgn(moves)}, ${idea}`,
              hint: name.slice(0, 3),
              icon: '♟️',
              copy: pgn(moves),
              actions: [{ title: 'Open on Lichess', icon: 'external', run: (ctx) => ctx.go(`https://lichess.org/analysis/pgn/${moves.replace(/ /g, '_')}`) }],
            }))
        },
      }),
    },
  ],
}

export const demo = 'chess openings'
export const tests = [
  { item: 0, rows: 44, first: 'Italian Game', shows: '1. e4 e5 2. Nf3 Nc6 3. Bc4' },
  { item: 0, type: 'najdorf', rows: 1, shows: 'B90', then: { enter: true, copies: '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6' } },
  { item: 0, type: "queen's gambit", rows: 3, then: { action: 'Lichess', opens: 'https://lichess.org/analysis/pgn/d4_d5_c4' } },
  { item: 0, type: 'grunfeld defence', rows: 1, shows: 'D80' },
  { item: 0, type: '1. e4 c5', rows: 4, first: 'Sicilian Defense' },
  { item: 0, type: 'f4', rows: 1, first: 'Bird Opening' },
  { item: 0, type: 'a4', rows: 0, shows: 'No opening' },
]

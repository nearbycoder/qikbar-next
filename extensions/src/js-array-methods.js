// Each example starts from this array.
const START = '[3, 1, 2]'
const METHODS = `Make a new array
map|a.map((x) => x * 2)|[6, 2, 4]|Change every item
filter|a.filter((x) => x > 1)|[3, 2]|Keep items that pass a test
slice|a.slice(0, 2)|[3, 1]|Copy a part; negative numbers count from the end
concat|a.concat([4, 5])|[3, 1, 2, 4, 5]|Join arrays
flat|[1, [2, [3]]].flat()|[1, 2, [3]]|Unpack nested arrays, one level unless told
flatMap|a.flatMap((x) => [x, x])|[3, 3, 1, 1, 2, 2]|Map to none, one or several items each
toSorted|a.toSorted((x, y) => x - y)|[1, 2, 3]|Sort a copy; without a function as text
toReversed|a.toReversed()|[2, 1, 3]|Reverse a copy
toSpliced|a.toSpliced(1, 1)|[3, 2]|Copy with items removed or added
with|a.with(0, 9)|[9, 1, 2]|Copy with one item replaced
Array.from|Array.from({ length: 3 }, (_, i) => i)|[0, 1, 2]|Make from a length, set or string
Array.of|Array.of(7)|[7]|Make from the arguments
Set|[...new Set([1, 1, 2])]|[1, 2]|Remove duplicates
Object.groupBy|Object.groupBy(a, (x) => (x > 1 ? 'big' : 'small'))|{ big: [3, 2], small: [1] }|Group items by a key
Find and test
find|a.find((x) => x < 3)|1|First item that passes, if any
findLast|a.findLast((x) => x < 3)|2|Last item that passes
findIndex|a.findIndex((x) => x < 3)|1|Position of the first that passes, or -1
findLastIndex|a.findLastIndex((x) => x < 3)|2|Position of the last that passes, or -1
indexOf|a.indexOf(2)|2|Position of a value, or -1
lastIndexOf|a.lastIndexOf(3)|0|Last position of a value, or -1
includes|a.includes(2)|true|Is this value in it
some|a.some((x) => x > 2)|true|Does any item pass
every|a.every((x) => x > 0)|true|Do all items pass; true when empty
at|a.at(-1)|2|Item at a position, from the end with a minus
Array.isArray|Array.isArray(a)|true|Is it an array
Get one value
reduce|a.reduce((sum, x) => sum + x, 0)|6|Combine all items, such as a sum
reduceRight|a.reduceRight((all, x) => all + x, '')|'213'|Combine all items, from the end
join|a.join('-')|'3-1-2'|Make text with a separator
Math.max|Math.max(...a)|3|Largest number
Go through
forEach|a.forEach((x) => console.log(x))|prints 3, 1, 2|Do something for each item; can’t stop early
entries|[...a.entries()]|[[0, 3], [1, 1], [2, 2]]|Pairs of position and item
Change the array itself
push|a.push(4)|4|Add at the end; gives the new length
pop|a.pop()|2|Remove the last item and give it
unshift|a.unshift(0)|4|Add at the start; gives the new length
shift|a.shift()|3|Remove the first item and give it
splice|a.splice(1, 1)|[1]|Remove or insert anywhere; gives what was removed
sort|a.sort((x, y) => x - y)|[1, 2, 3]|Sort in place; without a function as text
reverse|a.reverse()|[2, 1, 3]|Reverse in place
fill|a.fill(0)|[0, 0, 0]|Set every item to one value`

export default {
  id: 'js-array-methods',
  title: 'JavaScript Array Methods',
  about: 'Find the array method for a job, with an example and its result.',
  icon: 'braces',
  tags: ['Developer'],
  items: [
    {
      title: 'JavaScript Array Methods',
      keywords: ['js', 'typescript', 'map', 'filter', 'reduce', 'sort', 'unique', 'splice'],
      run() {
        let section
        return {
          title: 'Array Methods',
          placeholder: 'What do you want to do?',
          empty: 'No method for that',
          split: true,
          list: METHODS.split('\n').flatMap((line) => {
            const [, title, copy, result, about] = line.match(/^([\w.]+)\|(.+)\|(.+)\|(.+)$/) ?? []
            if (!title) return (section = line), []
            return [{ title, section, copy, keywords: [about], detail: `${about}.\n\n\`\`\`js\n${/\ba\b/.test(copy) ? `const a = ${START}\n` : ''}${copy}\n// ${result}\n\`\`\`` }]
          }),
        }
      },
    },
  ],
}

export const demo = 'array methods'
export const tests = [
  {
    name: 'every example gives the result that is shown',
    item: 0,
    min: 35,
    check({ rows }) {
      const run = (code) => JSON.stringify((0, eval)(`(() => { const console = { log() {} }; const a = [3, 1, 2]; return ${code} })()`))
      return rows.flatMap((r) => (r.title === 'forEach' || run(r.copy) === run(`(${r.detail.match(/\/\/ (.+)/)[1]})`) ? [] : [r.title])).join() || true
    },
  },
  { item: 0, type: 'duplicates', rows: 1, shows: '[...new Set([1, 1, 2])]' },
  { item: 0, type: 'groupBy', then: { pick: 0, copies: "Object.groupBy(a, (x) => (x > 1 ? 'big' : 'small'))" } },
  { item: 0, select: 'reduce', shows: ['const a = [3, 1, 2]', '// 6'] },
  { item: 0, type: 'photoshop', rows: 0, shows: 'No method for that' },
]

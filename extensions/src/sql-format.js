// Capitals for the words of SQL. Functions and types stay as they are.
const WORDS = /^(select|from|where|having|limit|offset|fetch|union|intersect|except|values|set|returning|with|insert|update|delete|into|group|order|partition|by|left|right|full|inner|cross|natural|outer|join|on|using|and|or|not|in|is|null|i?like|between|exists|as|distinct|all|any|case|when|then|else|end|asc|desc|create|alter|drop|table|primary|foreign|key|references|default|unique|check|constraint|if|over|true|false|recursive|lateral|escape|conflict|duplicate|do|for|cascade|restrict|add|column|replace|truncate|explain|analyze|filter|nulls)$/i
const CLAUSE = /^(SELECT|FROM|WHERE|HAVING|LIMIT|OFFSET|FETCH|UNION|INTERSECT|EXCEPT|VALUES|SET|RETURNING|GROUP BY|ORDER BY|.*JOIN)$/
const TOKEN = /--[^\n]*|(?<=^\s*|\n\s*)#[^\n]*|#(?=\s)[^\n]*|\/\*[^]*?\*\/|'(?:''|[^'])*'|"[^"]*"|`[^`]*`|\$(\w*)\$[^]*?\$\1\$|\[[^\]\n]*]|\b(?:group|order|partition)\s+by\b|\b(?:primary|foreign)\s+key\b|\b(?:natural\s+)?(?:(?:left|right|full)\s+(?:outer\s+)?|inner\s+|cross\s+)?join\b|[@#:]*[\w$][\w$@#:.]*|[-+*/<>=~!@#%^&|?]+|\S/gi

/** MySQL writes a quote in a text as \', and other databases as ''. */
const ESCAPED = new RegExp(TOKEN.source.replace("''|[^']", "''|\\\\[^]|[^'\\\\]"), 'gi')

function format(sql) {
  let out = ''
  let frame = { query: true, depth: 0 }
  let stack = []
  let end = 0
  let last = ''
  /** What to put before the next token. */
  let next
  const nl = (more = 0) => '\n' + '  '.repeat(frame.depth + more)
  const tokens = [...sql.matchAll(/\\'\w/.test(sql) ? ESCAPED : TOKEN)]
  for (const [i, { 0: raw, index }] of tokens.entries()) {
    const words = raw.split(/\s+/)
    const token = words.every((w) => WORDS.test(w)) ? words.join(' ').toUpperCase() : raw
    const loose = index > end || /^[<>=!]+$/.test(raw) || /^([<>=!]+|,)$/.test(last)
    end = index + raw.length
    let gap = next ?? (!loose || last === '(' || /^[,;)]$/.test(token) ? '' : ' ')
    next = undefined
    if (frame.query && !frame.cases) {
      if (CLAUSE.test(token) && !/^(DELETE|UPDATE|DISTINCT|=)$/.test(last)) {
        gap = nl()
        frame.list = { SELECT: 1, SET: 1, VALUES: 1 }[token]
        if (frame.list) next = nl(1)
      } else if (/^(AND|OR)$/.test(token)) {
        if (!frame.between && last !== 'CREATE') gap = nl(1)
        frame.between = false
      }
      if (token === 'WITH' && !last) frame.list = 0
    }
    if (token === 'DISTINCT' && last === 'SELECT') [gap, next] = [' ', gap]
    if (token === 'BETWEEN') frame.between = true
    if (token === 'CASE') frame.cases = (frame.cases ?? 0) + 1
    if (token === 'END' && frame.cases) frame.cases--
    if (token === ')' && stack[0]) {
      const { block } = frame
      frame = stack.pop()
      if (block) gap = '\n' + '  '.repeat(block - 1)
    }
    out += (out && gap) + token
    if (token === '(') {
      const query = /^(select|with)$/i.test(tokens[i + 1]?.[0])
      const table = !stack[0] && /^CREATE\b[^(]* TABLE\b[^(]*\($/.test(out.slice(out.lastIndexOf(';') + 1).trim())
      const depth = out.match(/\n( *)[^\n]*$|$/)[1]?.length / 2 + 1 || 1
      stack.push(frame)
      frame = { query, depth, block: (query || table) && depth }
      if (table) frame.list = 0
      if (query || table) next = nl()
    }
    if (token === ',' && frame.list !== undefined && !frame.cases) next = nl(frame.list)
    if (/^(--|#(?!\w*$))/.test(token)) next = nl(frame.list)
    last = token
    if (token === ';') {
      frame = { query: true, depth: 0 }
      stack = []
      last = ''
      next = '\n\n'
    }
  }
  return out
}

export default {
  id: 'sql-format',
  title: 'SQL Formatter',
  about: 'Lay out a long SQL query over lines, with keywords in capitals.',
  icon: 'database',
  tags: ['Developer'],
  items: [
    {
      title: 'Format SQL',
      keywords: ['pretty', 'beautify', 'indent', 'query', 'postgres', 'mysql', 'sqlite'],
      run: ({ selection }) => ({
        title: 'Format SQL',
        button: 'Format',
        form: [{ name: 'sql', label: 'SQL', type: 'textarea', value: selection, placeholder: 'select id, name from users where active' }],
        submit({ sql }) {
          const copy = format(sql)
          if (!copy) throw new Error('Paste an SQL query')
          return { title: 'Formatted SQL', detail: `~~~~sql\n${copy}\n~~~~`, copy }
        },
      }),
    },
  ],
}

export const demo = 'format sql'

const sql = (sql, ...lines) => ({ item: 0, then: [{ submit: { sql } }, { enter: true, copies: lines.join('\n') }] })
export const tests = [
  sql(
    "select u.id, count(*) as n from users u left  join orders o on o.user_id=u.id where u.age between 18 and 65 and (u.plan = 'pro' or u.trial) group by u.id order by n desc limit 10",
    'SELECT', '  u.id,', '  count(*) AS n', 'FROM users u', 'LEFT JOIN orders o ON o.user_id = u.id', 'WHERE u.age BETWEEN 18 AND 65', "  AND (u.plan = 'pro' OR u.trial)", 'GROUP BY u.id', 'ORDER BY n DESC', 'LIMIT 10',
  ),
  sql(
    'select distinct a from (select b, c from t) x; delete from y where id=1',
    'SELECT DISTINCT', '  a', 'FROM (', '  SELECT', '    b,', '    c', '  FROM t', ') x;', '', 'DELETE FROM y', 'WHERE id = 1',
  ),
  sql("select case when a and b then 'x  and' else data->>'k' end, extract(year from d) from t", 'SELECT', "  CASE WHEN a AND b THEN 'x  and' ELSE data->>'k' END,", '  extract(year FROM d)', 'FROM t'),
  sql('with a as (select 1), b as (select 2) select * from a, b', 'WITH a AS (', '  SELECT', '    1', '),', 'b AS (', '  SELECT', '    2', ')', 'SELECT', '  *', 'FROM a, b'),
  sql('create table t (id int primary key, name varchar(20) not null)', 'CREATE TABLE t (', '  id int PRIMARY KEY,', '  name varchar(20) NOT NULL', ')'),
  sql("insert into t (a,b) values (1,'x'),(2,'y')", 'INSERT INTO t (a, b)', 'VALUES', "  (1, 'x'),", "  (2, 'y')"),
  sql('select 1 -- one\nfrom t', 'SELECT', '  1 -- one', 'FROM t'),
  sql('update t set a = 1, b = 2 where id in (select id from u)', 'UPDATE t', 'SET', '  a = 1,', '  b = 2', 'WHERE id IN (', '  SELECT', '    id', '  FROM u', ')'),
  // MySQL: escaped quotes, and comments that must keep their own line.
  sql("select 'it\\'s  and  that' from t", 'SELECT', "  'it\\'s  and  that'", 'FROM t'),
  sql("select 1 from t where a like '%\\%' escape '\\' and b = 'x  y'", 'SELECT', '  1', 'FROM t', "WHERE a LIKE '%\\%' ESCAPE '\\'", "  AND b = 'x  y'"),
  sql('#all of them\nselect 1 # one and two\nfrom #tmp', '#all of them', 'SELECT', '  1 # one and two', 'FROM #tmp'),
  sql('insert into t (a) values (1) on duplicate key update a = values(a)', 'INSERT INTO t (a)', 'VALUES', '  (1) ON DUPLICATE KEY UPDATE a = VALUES(a)'),
  { item: 0, submit: { sql: '  ' }, fails: 'Paste an SQL query' },
]

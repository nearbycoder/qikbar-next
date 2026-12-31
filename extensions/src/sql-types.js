const DATABASES = ['PostgreSQL', 'MySQL', 'SQLite', 'SQL Server']
// What for|the type in each database|note
const TYPES = `Small whole number|smallint|SMALLINT|INTEGER|smallint|2 bytes, -32,768 to 32,767
Whole number|integer|INT|INTEGER|int|4 bytes, up to 2,147,483,647
Big whole number|bigint|BIGINT|INTEGER|bigint|8 bytes, up to 9,223,372,036,854,775,807
Id that counts up|bigint GENERATED ALWAYS AS IDENTITY|BIGINT AUTO_INCREMENT|INTEGER PRIMARY KEY|bigint IDENTITY|
Money, exact decimals|numeric(12, 2)|DECIMAL(12, 2)|INTEGER|decimal(12, 2)|Never use a floating point type. SQLite has no exact decimals, so store cents.
Measurement, floating point|double precision|DOUBLE|REAL|float|8 bytes, about 15 digits
Yes or no|boolean|BOOLEAN|INTEGER|bit|MySQL stores it as TINYINT(1)
Short text with a limit|varchar(255)|VARCHAR(255)|TEXT|nvarchar(255)|PostgreSQL gains nothing from a limit; text is as fast. SQLite ignores it.
Long text|text|MEDIUMTEXT|TEXT|nvarchar(max)|TEXT in MySQL ends at 64 KB, MEDIUMTEXT at 16 MB
Date|date|DATE|TEXT|date|SQLite: store it as 2026-01-31
Moment in time|timestamptz|DATETIME(3)|TEXT|datetimeoffset|MySQL’s DATETIME has no time zone, so store UTC. SQLite: store ISO text or Unix seconds.
Time of day|time|TIME|TEXT|time|
UUID|uuid|BINARY(16)|TEXT|uniqueidentifier|MySQL: UUID_TO_BIN() and BIN_TO_UUID() convert it
JSON|jsonb|JSON|TEXT|nvarchar(max)|jsonb can be indexed. SQLite has functions for JSON in text. SQL Server has a json type since 2025.
Bytes, file|bytea|LONGBLOB|BLOB|varbinary(max)|Large files are better kept outside the database
One of a few values|CREATE TYPE … AS ENUM|ENUM('a', 'b')|TEXT CHECK (…)|varchar(20) CHECK (…)|
List|text[]|JSON|TEXT|nvarchar(max)|Often a table of its own is better
IP address|inet|VARBINARY(16)|TEXT|varchar(45)|MySQL: INET6_ATON() and INET6_NTOA() convert it
Point on the map|geography(Point, 4326)|POINT SRID 4326|REAL|geography|PostgreSQL needs PostGIS. SQLite: two columns.`

export default {
  id: 'sql-types',
  title: 'SQL Data Types',
  about: 'Pick the right column type in PostgreSQL, MySQL, SQLite or SQL Server.',
  icon: 'database',
  tags: ['Developer'],
  prefs: [{ name: 'database', label: 'Your database', type: 'select', value: DATABASES[0], options: DATABASES }],
  items: [
    {
      title: 'SQL Data Types',
      keywords: ['column', 'postgres', 'mysql', 'sqlite', 'mssql', 'varchar', 'integer', 'timestamp'],
      run({ prefs }) {
        const own = DATABASES.indexOf(prefs.database)
        return {
          title: `Types for ${prefs.database}`,
          placeholder: 'What will the column hold?',
          empty: 'No type for that. Try number, text, date or JSON.',
          split: true,
          list: TYPES.split('\n').map((line) => {
            const [title, ...types] = line.split('|')
            const note = types.pop()
            // A long type would push the title out; it is in the side pane too.
            return { title, hint: types[own].length < 15 ? types[own] : undefined, copy: types[own], keywords: types, detail: `${types.map((t, i) => `- ${DATABASES[i]}: \`${t}\``).join('\n')}\n\n${note}` }
          }),
        }
      },
    },
  ],
}

export const demo = 'sql data types'
export const tests = [
  { item: 0, rows: 19, shows: ['Types for PostgreSQL', 'smallint'] },
  { item: 0, type: 'money', rows: 1, shows: 'store cents', then: { pick: 0, copies: 'numeric(12, 2)' } },
  { prefs: { database: 'MySQL' }, item: 0, type: 'moment', shows: ['Types for MySQL', 'PostgreSQL: `timestamptz`'], then: { pick: 0, copies: 'DATETIME(3)' } },
  { item: 0, type: 'uniqueidentifier', first: 'UUID' },
  { item: 0, type: 'spreadsheet', rows: 0, shows: 'No type for that' },
]

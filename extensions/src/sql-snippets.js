const SNIPPETS = `Find duplicate rows|having count repeated
SELECT email, COUNT(*)
FROM users
GROUP BY email
HAVING COUNT(*) > 1;
~Delete duplicate rows|dedupe keep first oldest
DELETE FROM users
WHERE email IS NOT NULL AND id NOT IN (
  SELECT MIN(id) FROM users GROUP BY email
);
-- MySQL: put the subquery inside another SELECT.
~Insert or update|upsert on conflict duplicate key merge
INSERT INTO users (email, name)
VALUES ('ada@example.com', 'Ada')
ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name;
-- MySQL: ON DUPLICATE KEY UPDATE name = VALUES(name)
~Latest row of each group|top n per group row_number partition newest
SELECT *
FROM (
  SELECT o.*, ROW_NUMBER() OVER (
    PARTITION BY customer_id ORDER BY created_at DESC
  ) AS n
  FROM orders o
) ranked
WHERE n = 1;
~Running total|cumulative sum window over
SELECT created_at, amount,
  SUM(amount) OVER (ORDER BY created_at, id) AS total
FROM orders;
~Change from the previous row|lag difference delta growth
SELECT created_at, amount,
  amount - LAG(amount) OVER (ORDER BY created_at, id) AS difference
FROM orders;
~Rows without a match|anti join missing orphan not exists left join
SELECT u.*
FROM users u
WHERE NOT EXISTS (
  SELECT 1 FROM orders o WHERE o.customer_id = u.id
);
~Update from another table|join update set from
UPDATE orders
SET status = 'vip'
FROM users
WHERE users.id = orders.customer_id AND users.name = 'Ada';
-- MySQL: UPDATE orders JOIN users ON … SET …
~Next page by the last id|keyset pagination cursor offset limit
SELECT *
FROM orders
WHERE (created_at, id) < ('2026-01-15', 1042)
ORDER BY created_at DESC, id DESC
LIMIT 20;
~Count per month|group by date_trunc report
SELECT DATE_TRUNC('month', created_at) AS month, COUNT(*)
FROM orders
GROUP BY 1
ORDER BY 1;
-- PostgreSQL. MySQL: DATE_FORMAT(created_at, '%Y-%m-01')
~Fill in missing days|generate_series gaps calendar zero
SELECT day::date, COUNT(o.id)
FROM GENERATE_SERIES(DATE '2026-01-01', DATE '2026-01-31', '1 day') AS day
LEFT JOIN orders o
  ON o.created_at >= day AND o.created_at < day + INTERVAL '1 day'
GROUP BY day
ORDER BY day; -- PostgreSQL
~Rows to columns|pivot case crosstab
SELECT customer_id,
  SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END) AS paid,
  SUM(CASE WHEN status = 'open' THEN amount ELSE 0 END) AS open
FROM orders
GROUP BY customer_id;
~Walk a tree|recursive cte hierarchy parent child
WITH RECURSIVE tree AS (
  SELECT id, name, 0 AS depth
  FROM categories
  WHERE parent_id IS NULL
  UNION ALL
  SELECT c.id, c.name, t.depth + 1
  FROM categories c
  JOIN tree t ON c.parent_id = t.id
)
SELECT * FROM tree;
~See why a query is slow|explain analyze plan performance index
EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM orders WHERE customer_id = 7; -- PostgreSQL
-- It really runs the query.
~Add an index without blocking writes|create index concurrently
CREATE INDEX CONCURRENTLY orders_customer_id_idx
ON orders (customer_id); -- PostgreSQL, outside a transaction
~Largest tables|size disk space
SELECT relname, PG_SIZE_PRETTY(PG_TOTAL_RELATION_SIZE(oid)) AS size
FROM pg_class
WHERE relkind = 'r'
ORDER BY PG_TOTAL_RELATION_SIZE(oid) DESC
LIMIT 10; -- PostgreSQL
~Try a change first|transaction begin rollback commit undo
BEGIN;
UPDATE orders SET status = 'paid' WHERE id = 1042;
SELECT * FROM orders WHERE id = 1042;
ROLLBACK; -- or COMMIT`

export default {
  id: 'sql-snippets',
  title: 'SQL Snippets',
  about: 'Copy SQL for upserts, duplicates, running totals, paging and trees.',
  icon: 'database',
  tags: ['Developer'],
  items: [
    {
      title: 'SQL Snippets',
      keywords: ['query', 'postgres', 'mysql', 'sqlite', 'database', 'upsert'],
      run: () => ({
        title: 'SQL Snippets',
        placeholder: 'What should the query do?',
        empty: 'No snippet for that',
        split: true,
        list: SNIPPETS.split('\n~').map((s) => {
          const [, title, words, copy] = s.match(/^(.+)\|(.+)\n([^]+)$/)
          return { title, keywords: words.split(' '), copy, detail: '```sql\n' + copy + '\n```' }
        }),
      }),
    },
  ],
}

export const demo = 'sql snippets'
export const tests = [
  { item: 0, rows: 17, shows: 'HAVING COUNT(*) > 1;' },
  { item: 0, type: 'upsert', rows: 1, shows: 'ON CONFLICT (email)', then: { pick: 0, copies: /^INSERT INTO users \(email, name\)\nVALUES/ } },
  // NULL is not a duplicate of NULL, and CHANGE is a reserved word in MySQL.
  { item: 0, type: 'delete duplicate', rows: 1, shows: 'WHERE email IS NOT NULL AND id NOT IN' },
  { item: 0, type: 'lag', shows: 'AS difference' },
  { item: 0, type: 'pagination', first: 'Next page by the last id' },
  { item: 0, type: 'graphql', rows: 0, shows: 'No snippet for that' },
]

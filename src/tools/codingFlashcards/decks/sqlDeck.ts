import type { FlashcardDeck } from '../types';
import { card } from './card';

export const SQL_DECK: FlashcardDeck = {
    id: 'sql-queries',
    category: 'cs',
    categoryLabel: 'CS Fundamentals',
    title: 'SQL Queries & Joins',
    subtitle: 'Writing the queries interviews actually ask for',
    cards: [
        card(
            'sql-queries-1',
            'Joins',
            'INNER JOIN vs LEFT JOIN',
            'INNER keeps only rows that match on both sides. LEFT keeps every row from the left table, with NULLs where the right has no match.',
            ['Left', 'Match', 'Right']
        ),
        card(
            'sql-queries-2',
            'Joins',
            'Find all customers who have never ordered',
            'SELECT c.* FROM customers c LEFT JOIN orders o ON o.customer_id = c.id WHERE o.id IS NULL;  (or NOT EXISTS)',
            ['Left join', 'IS NULL', 'Unmatched']
        ),
        card(
            'sql-queries-3',
            'Joins',
            'Why can a filter in WHERE turn a LEFT JOIN into an INNER JOIN?',
            'WHERE runs after the join and removes the NULL rows. Put conditions on the right table in the ON clause to keep unmatched left rows.',
            ['ON', 'Join', 'WHERE']
        ),
        card(
            'sql-queries-4',
            'Aggregation',
            'WHERE vs HAVING',
            'WHERE filters rows before grouping. HAVING filters groups afterwards: GROUP BY dept HAVING COUNT(*) > 5.',
            ['WHERE', 'GROUP', 'HAVING']
        ),
        card(
            'sql-queries-5',
            'Aggregation',
            'COUNT(*) vs COUNT(column) vs COUNT(DISTINCT column)',
            'COUNT(*) counts rows. COUNT(column) skips NULLs. COUNT(DISTINCT column) counts the different non-NULL values.',
            ['Rows', 'Non-null', 'Unique']
        ),
        card(
            'sql-queries-6',
            'Order',
            'In what logical order is a SELECT evaluated?',
            'FROM and JOIN, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT. That is why WHERE cannot use a column alias from SELECT.',
            ['FROM', 'WHERE', 'SELECT']
        ),
        card(
            'sql-queries-7',
            'Queries',
            'Find the second highest salary',
            'SELECT MAX(salary) FROM employees WHERE salary < (SELECT MAX(salary) FROM employees);  or use DENSE_RANK() and take rank 2.',
            ['Max', 'Exclude', 'Max']
        ),
        card(
            'sql-queries-8',
            'Queries',
            'Find duplicate email addresses',
            'SELECT email, COUNT(*) FROM users GROUP BY email HAVING COUNT(*) > 1;',
            ['Group', 'Count', 'Keep ', '1']
        ),
        card(
            'sql-queries-9',
            'Window',
            'ROW_NUMBER vs RANK vs DENSE_RANK on ties',
            'ROW_NUMBER: 1,2,3 whatever the ties. RANK: 1,1,3. DENSE_RANK: 1,1,2.',
            ['1,2,3', '1,1,3', '1,1,2']
        ),
        card(
            'sql-queries-10',
            'Window',
            'Get the latest order for each customer',
            'Number them with ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY created_at DESC) in a subquery, then keep rows numbered 1.',
            ['Partition', 'Order', 'Pick 1']
        ),
        card(
            'sql-queries-11',
            'Pitfalls',
            'Why can NOT IN with a subquery return no rows at all?',
            'If the subquery yields a NULL, every comparison becomes unknown. Use NOT EXISTS, or filter the NULLs out.',
            ['NULL', 'Unknown', 'Empty']
        ),
        card(
            'sql-queries-12',
            'Pitfalls',
            'UNION vs UNION ALL',
            'UNION removes duplicates, which costs a sort or hash. UNION ALL keeps everything and is faster; use it when duplicates are impossible or wanted.',
            ['Combine', 'Dedupe', 'Result']
        )
    ]
};

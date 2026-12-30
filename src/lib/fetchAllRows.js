// The Supabase API returns at most 1000 rows per request, so a plain select silently drops the rest.

export const PAGE_SIZE = 1000;

/**
 * Loads every row of a query by paging through it with .range().
 * `makeQuery` returns a fresh query builder each call; give it an .order() on a unique column
 * so pages don't overlap or skip rows. Throws the first Supabase error.
 * `concurrency` pages are requested at once: use it for tables known to be several pages long.
 */
export async function fetchAllRows(makeQuery, pageSize = PAGE_SIZE, concurrency = 1) {
  const all = [];
  for (let from = 0; ; from += pageSize * concurrency) {
    const pages = await Promise.all(
      Array.from({ length: concurrency }, (_, i) => makeQuery().range(from + i * pageSize, from + (i + 1) * pageSize - 1))
    );
    for (const { data, error } of pages) {
      if (error) throw error;
      const rows = data || [];
      all.push(...rows);
      if (rows.length < pageSize) return all;
    }
  }
}

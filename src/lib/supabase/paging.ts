/**
 * 1 回の問い合わせで返る行数には上限がある（Supabase の既定は 1,000 行。それを超えた分は黙って切れる）。
 * 上限を超えうる一覧は、この関数で 1,000 行ずつ続きを読む（Step 3-0）。
 * page(from, to) は .range(from, to) を付けた問い合わせを返すこと。並び順は一意に決まるようにする（id を最後に並べるなど）。
 */
export const PAGE_SIZE = 1000;

export async function fetchAllPages<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
  opts: { pageSize?: number; max?: number } = {},
): Promise<T[]> {
  const size = opts.pageSize ?? PAGE_SIZE;
  const max = opts.max ?? 100_000;
  const out: T[] = [];
  for (let from = 0; from < max; from += size) {
    const { data, error } = await page(from, Math.min(from + size, max) - 1);
    if (error) throw new Error(error.message);
    const rows = data ?? [];
    out.push(...rows);
    // 返ってきた行が頼んだ数より少なければ終わり
    if (rows.length < Math.min(size, max - from)) break;
  }
  return out;
}

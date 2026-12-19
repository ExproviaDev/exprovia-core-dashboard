export type SearchOption = {
  value: string;
  label: string;
  /** other words people search it by */
  keywords?: string;
};

/** The options that have every typed word in their label, value or keywords; a label that starts with it first */
export function findOptions<T extends SearchOption>(options: readonly T[], typed: string): T[] {
  const q = typed
    .trim()
    .toLowerCase()
    .replace(/gmt/g, 'utc')
    .replace(/utc\s+/g, 'utc');
  const words = q.split(/[\s,]+/).filter(Boolean);
  const hits = options.filter((o) => {
    const text = `${o.label} ${o.value.replace(/[/_]/g, ' ')} ${o.keywords ?? ''}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });
  const starts = (o: T) => o.label.toLowerCase().startsWith(q);
  return [...hits.filter(starts), ...hits.filter((o) => !starts(o))];
}

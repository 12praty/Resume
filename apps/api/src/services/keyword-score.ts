export function extractKeywords(jobDescription: string) {
  const raw = jobDescription
    .toLowerCase()
    .replace(/[^a-z0-9+\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  const stop = new Set([
    "the", "and", "or", "to", "of", "a", "in", "for",
    "with", "on", "you", "we", "our", "is", "are",
    "as", "at", "an", "be", "by", "it", "that", "this",
    "not", "no", "but", "from", "your", "will", "all",
    "can", "has", "have", "been", "was", "were", "their",
    "them", "they", "its", "also", "than", "then", "each",
    "which", "who", "how", "when", "where", "what", "why",
    "about", "into", "over", "such", "only", "other",
    "more", "some", "these", "those", "very", "just",
    "most", "any", "both", "each", "few", "own"
  ]);

  const freq = new Map<string, number>();
  for (const t of raw) {
    if (t.length < 3) continue;
    if (stop.has(t)) continue;
    freq.set(t, (freq.get(t) ?? 0) + 1);
  }

  return [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([k]) => k);
}

export function keywordCoverageScore(keywords: string[], text: string) {
  const hay = text.toLowerCase();
  if (keywords.length === 0) return 50;
  const hits = keywords.filter((k) => hay.includes(k)).length;
  return Math.round((hits / keywords.length) * 100);
}

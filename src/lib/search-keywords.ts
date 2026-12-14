/**
 * Normalizes Arabic text (removes diacritics, unifies alef/taa/yaa)
 * and builds prefix tokens for Firestore array-contains partial search.
 */
export function normalizeArabic(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/\s+/g, " ");
}

export function generateSearchKeywords(
  fullName: string,
  caseCode?: string,
  nationalId?: string
): string[] {
  const tokens = new Set<string>();
  const normalized = normalizeArabic(fullName);

  for (const word of normalized.split(" ")) {
    if (!word) continue;
    for (let i = 2; i <= word.length; i++) {
      tokens.add(word.slice(0, i));
    }
  }

  if (normalized.length >= 2) {
    tokens.add(normalized);
  }
  if (caseCode) {
    tokens.add(caseCode.toLowerCase());
  }
  if (nationalId) {
    tokens.add(nationalId.trim());
  }

  return Array.from(tokens);
}

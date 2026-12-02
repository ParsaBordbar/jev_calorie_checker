const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";

export function normalize(s: string): string {
  return s
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/‌/g, " ") // ZWNJ → space
    .replace(/[ً-ْٰ]/g, "") // harakat
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
    .replace(/[()،,.!?؟:]/g, " ")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

// Capturing group keeps the separators so "with"-joins can be undone below.
const SEPARATOR = /(\r?\n|[،,;+]|\s+و\s+|\s+and\s+|\s+با\s+|\s+with\s+)/i;
const WITH = /^\s+(با|with)\s+$/i;

/**
 * Splits a meal description into individual food items.
 * Separators: newline, Persian/Latin comma, semicolon, plus, " و ", " and ", " با ", " with ".
 * A " با "/" with " join is kept intact when the joined phrase contains one of
 * `protectedNames` (DB names such as "پلو کته با روغن" / "Keteh Rice with Oil").
 */
export function splitItems(text: string, protectedNames: string[] = []): string[] {
  const protectedNorm = protectedNames.map(normalize).filter((n) => /\s(با|with)\s/.test(n));
  const parts = text.split(SEPARATOR); // [text, sep, text, sep, ...]
  const out: string[] = [];
  let current = parts[0] ?? "";

  for (let i = 1; i < parts.length; i += 2) {
    const sep = parts[i]!;
    const next = parts[i + 1] ?? "";
    const joined = current + sep + next;
    const spansJoin = (p: string) => normalize(joined).includes(p) && !normalize(current).includes(p);
    if (WITH.test(sep) && protectedNorm.some(spansJoin)) {
      current = joined;
    } else {
      out.push(current);
      current = next;
    }
  }
  out.push(current);
  return out.map((s) => s.trim()).filter(Boolean);
}
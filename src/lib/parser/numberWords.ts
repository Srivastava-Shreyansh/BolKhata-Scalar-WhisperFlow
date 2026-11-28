const NUMBER_WORD_MAP: Record<string, number> = {
  // Fractional Hindi / Hinglish
  aadha: 0.5,
  adha: 0.5,
  half: 0.5,
  paav: 0.25,
  pao: 0.25,
  quarter: 0.25,
  sava: 1.25,
  dedh: 1.5,
  dhai: 2.5,

  // 0 - 20 (Hindi/Hinglish + English)
  zero: 0,
  shunya: 0,
  ek: 1,
  one: 1,
  do: 2,
  two: 2,
  teen: 3,
  three: 3,
  char: 4,
  chaar: 4,
  four: 4,
  paanch: 5,
  panch: 5,
  five: 5,
  chhe: 6,
  che: 6,
  six: 6,
  saat: 7,
  seven: 7,
  aath: 8,
  eight: 8,
  nau: 9,
  nine: 9,
  das: 10,
  ten: 10,
  gyarah: 11,
  eleven: 11,
  barah: 12,
  twelve: 12,
  terah: 13,
  thirteen: 13,
  chaudah: 14,
  fourteen: 14,
  pandrah: 15,
  fifteen: 15,
  solah: 16,
  sixteen: 16,
  satrah: 17,
  seventeen: 17,
  atharah: 18,
  eighteen: 18,
  unnis: 19,
  nineteen: 19,
  bees: 20,
  twenty: 20,

  // Tens & common kirana amounts
  pachis: 25,
  pachchis: 25,
  tees: 30,
  thirty: 30,
  chalis: 40,
  forty: 40,
  pachas: 50,
  pachaas: 50,
  fifty: 50,
  saath: 60,
  sixty: 60,
  sattar: 70,
  seventy: 70,
  assi: 80,
  eighty: 80,
  nabbe: 90,
  ninety: 90,
  sau: 100,
  hundred: 100,
  hazaar: 1000,
  hazar: 1000,
  thousand: 1000,
};

/**
 * Parses a single token as a number if it is numeric (e.g. "90", "₹150", "1.5")
 * or a known Hindi/Hinglish/English number word.
 */
export function parseNumberToken(token: string): number | null {
  const cleaned = token
    .trim()
    .toLowerCase()
    .replace(/^₹/, "")
    .replace(/,/g, "");

  if (!cleaned) return null;

  if (/^\d+(\.\d+)?$/.test(cleaned)) {
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  }

  if (Object.prototype.hasOwnProperty.call(NUMBER_WORD_MAP, cleaned)) {
    return NUMBER_WORD_MAP[cleaned];
  }

  return null;
}

/**
 * Replaces standalone number words in a token list with normalized numeric values
 * while handling simple multipliers like "do sau" -> 200 or "ek hazaar" -> 1000.
 */
export function resolveNumberSequences(tokens: string[]): Array<string | number> {
  const result: Array<string | number> = [];

  for (let i = 0; i < tokens.length; i++) {
    const num = parseNumberToken(tokens[i]);
    if (num === null) {
      result.push(tokens[i]);
      continue;
    }

    // Combine "do sau" -> 200 or "2 sau" -> 200 or "ek hazaar" -> 1000
    if (i + 1 < tokens.length) {
      const nextWord = tokens[i + 1].toLowerCase();
      if ((nextWord === "sau" || nextWord === "hundred") && num > 0 && num < 100) {
        result.push(num * 100);
        i += 1;
        continue;
      }
      if ((nextWord === "hazaar" || nextWord === "hazar" || nextWord === "thousand") && num > 0 && num < 1000) {
        result.push(num * 1000);
        i += 1;
        continue;
      }
    }

    result.push(num);
  }

  return result;
}

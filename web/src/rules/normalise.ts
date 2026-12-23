// Tidies Roman Urdu and Urdu spelling before the local-language patterns run.
// Roman Urdu has no standard spelling ("nahi", "nhi", "nahin"), so each pattern
// is written once, with the canonical spellings listed here.
// The English patterns do NOT use this: they run on the original text, as in v1.

/** canonical spelling → other ways people type it */
const VARIANTS: Readonly<Record<string, readonly string[]>> = {
  aaj: ['aj'],
  abhi: ['abi', 'abhee'],
  asaan: ['asan', 'aasan', 'aasaan'],
  baghair: ['baghir', 'bagair', 'bagher'],
  baithay: ['bethay', 'baithe', 'bethe', 'baithy', 'bethy'],
  batayein: ['batain', 'bataen', 'bataein', 'bataye', 'btayein', 'btain', 'btaein', 'batao', 'btao', 'bataiye'],
  bhej: ['bhaij', 'bejh', 'bhaj'],
  bhejein: ['bhejen', 'bhejain', 'bhaijein', 'bhaijen', 'bhejo', 'bhejy', 'bhejiye'],
  chahiye: ['chahie', 'chaheye', 'chahye', 'chahiay', 'chaiye'],
  dein: ['dain', 'dyn', 'deen', 'dijiye', 'dijye'],
  fees: ['fess', 'feez'],
  foran: ['fauran', 'foren', 'foura'],
  jaldi: ['jldi', 'jaldee'],
  jama: ['jma', 'jamah'],
  karein: ['karain', 'karen', 'kren', 'krein', 'krain', 'kerein', 'karo', 'kro', 'karden', 'kardein'],
  karwayein: ['karwain', 'krwain', 'krwayen', 'karwayen', 'karwaen', 'karwaein', 'karvayein', 'karwao', 'krwayein'],
  lakh: ['lac', 'lacs', 'lakhs'],
  mahana: ['mahina', 'mahine', 'mahinay', 'maheena', 'mahaana'],
  nahi: ['nahin', 'nahee', 'nhi', 'nai', 'nahii'],
  pakka: ['paka', 'pakki', 'paki'],
  paise: ['pesay', 'paisay', 'paisey', 'pese', 'peisay', 'paesay'],
  rupay: ['rupaye', 'rupy', 'rupey', 'rupiya', 'rupaya', 'rupiay'],
  rozana: ['rozaana', 'rozanah'],
  shanakhti: ['shinakhti', 'shanakhati', 'shnakhti'],
  sirf: ['srf', 'sirif'],
  tajurba: ['tajarba', 'tajruba', 'tajurbay', 'tajarbay'],
  visa: ['viza', 'veza'],
  wazifa: ['wazeefa', 'wazeefah', 'wazifah'],
  whatsapp: ['watsapp', 'whatsap', 'watsap', 'wattsapp', 'whtsapp', 'watsup'],
};

const CANONICAL = new Map<string, string>(
  Object.entries(VARIANTS).flatMap(([canonical, others]) => others.map((other) => [other, canonical])),
);

// Arabic keyboards type some letters with different code points from Urdu ones.
const URDU_LETTER_FIXES: Readonly<Record<string, string>> = {
  'ي': 'ی', // Arabic yeh → Urdu yeh
  'ى': 'ی', // alef maksura → Urdu yeh
  'ك': 'ک', // Arabic kaf → keheh
  'ه': 'ہ', // Arabic heh → heh goal
};

/** Also used on the Urdu patterns themselves, so both sides are spelled the same way. */
export function foldUrdu(text: string): string {
  return text
    .replace(/[ً-ٰٟـ]/g, '') // short-vowel marks and the stretching mark
    .replace(/[يىكه]/g, (letter) => URDU_LETTER_FIXES[letter] ?? letter);
}

function normaliseWord(word: string): string {
  // Three or more of the same letter is typing emphasis: "jaldiiii" → "jaldi".
  // Two are left alone, because "fees" and "aaj" need them.
  const collapsed = foldUrdu(word.toLowerCase()).replace(/(\p{L})\1{2,}/gu, '$1');
  return CANONICAL.get(collapsed) ?? collapsed;
}

export interface Normalised {
  text: string;
  /** Turns a match position in `text` back into a position in the original message. */
  toOriginal(start: number, end: number): { start: number; end: number };
}

export function normalise(original: string): Normalised {
  let text = '';
  // For each character of the normalised text: which part of the original it came from.
  const starts: number[] = [];
  const ends: number[] = [];
  // Alternates between words and the single characters that separate them.
  for (const match of original.matchAll(/[\p{L}\p{M}\p{N}ـ]+|[^]/gu)) {
    const piece = match[0];
    const from = match.index;
    const replacement = /^[\p{L}\p{M}\p{N}ـ]/u.test(piece) ? normaliseWord(piece) : piece;
    for (let i = 0; i < replacement.length; i += 1) {
      starts.push(from);
      ends.push(from + piece.length);
    }
    text += replacement;
  }
  return {
    text,
    toOriginal: (start, end) => ({ start: starts[start] ?? 0, end: ends[end - 1] ?? original.length }),
  };
}

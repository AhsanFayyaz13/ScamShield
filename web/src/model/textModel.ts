// The "second opinion": character 3–5-gram TF-IDF + logistic regression, trained
// in ml/train.py. This repeats scikit-learn's `char_wb` steps exactly, so a
// message scores the same here as in Python (tests/model checks this).

export interface TextModel {
  /** n-gram → [idf, coefficient] */
  ngrams: Record<string, [number, number]>;
  intercept: number;
  /** Probability at or above which the model calls a message scam-like. */
  threshold: number;
}

export interface TextScore {
  probability: number;
  /** Words that pushed the score towards "scam", strongest first. */
  topWords: string[];
}

const MIN_N = 3;
const MAX_N = 5;
const TOP_WORDS = 5;

/** The n-grams of one word padded with a space on each side, as char_wb makes them. */
export function wordNgrams(word: string): string[] {
  const chars = Array.from(` ${word} `); // by character, not by UTF-16 unit
  const grams: string[] = [];
  for (let n = MIN_N; n <= MAX_N; n += 1) {
    let offset = 0;
    grams.push(chars.slice(0, n).join(''));
    while (offset + n < chars.length) {
      offset += 1;
      grams.push(chars.slice(offset, offset + n).join(''));
    }
    if (offset === 0) break; // a short word is counted once, not once per n
  }
  return grams;
}

export function scoreText(model: TextModel, text: string): TextScore {
  const counts = new Map<string, number>();
  // How often each n-gram came from each word, to share its effect back to words.
  const sources = new Map<string, Map<string, number>>();
  for (const word of text.toLowerCase().split(/\s+/).filter(Boolean)) {
    for (const gram of wordNgrams(word)) {
      if (!Object.hasOwn(model.ngrams, gram)) continue;
      counts.set(gram, (counts.get(gram) ?? 0) + 1);
      const from = sources.get(gram) ?? new Map<string, number>();
      from.set(word, (from.get(word) ?? 0) + 1);
      sources.set(gram, from);
    }
  }

  // TF-IDF scaled to length 1, then the logistic regression sum.
  const norm = Math.sqrt([...counts].reduce((sum, [gram, n]) => sum + (n * model.ngrams[gram]![0]) ** 2, 0)) || 1;
  let total = model.intercept;
  const byWord = new Map<string, number>();
  for (const [gram, count] of counts) {
    const [idf, coefficient] = model.ngrams[gram]!;
    const effect = ((count * idf) / norm) * coefficient;
    total += effect;
    for (const [word, n] of sources.get(gram)!) byWord.set(word, (byWord.get(word) ?? 0) + (effect * n) / count);
  }

  const topWords = [...byWord]
    .filter(([, effect]) => effect > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, TOP_WORDS)
    .map(([word]) => word);
  return { probability: 1 / (1 + Math.exp(-total)), topWords };
}

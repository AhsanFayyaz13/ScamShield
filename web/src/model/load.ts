// Loads the files written by ml/export.py. Before any model is trained they do
// not exist, and the site uses the v1 weights with no second opinion.

import type { Scoring } from '../rules/score';
import { WEIGHTS } from '../rules/score';
import type { TextModel } from './textModel';

export interface Models {
  scoring?: Scoring;
  textModel?: TextModel;
}

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

/** A half-written or wrong file must not change anyone's score, so check it all. */
export function parseScoring(data: unknown): Scoring | undefined {
  const file = data as Partial<Scoring> | null;
  if (!file?.weights || !isNumber(file.intercept) || !isNumber(file.mediumFrom) || !isNumber(file.highFrom)) return undefined;
  const weights = file.weights;
  if (!Object.keys(WEIGHTS).every((id) => isNumber(weights[id as keyof typeof weights]))) return undefined;
  return { weights, intercept: file.intercept, mediumFrom: file.mediumFrom, highFrom: file.highFrom };
}

function parseTextModel(data: unknown): TextModel | undefined {
  const file = data as Partial<TextModel> | null;
  if (!file?.ngrams || !isNumber(file.intercept) || !isNumber(file.threshold)) return undefined;
  return file as TextModel;
}

/** A same-site static file, or null. Nothing about the user is sent. */
export async function fetchJson(path: string, fetcher: typeof fetch = fetch): Promise<unknown> {
  try {
    const response = await fetcher(`${import.meta.env.BASE_URL}${path}`);
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

export async function loadModels(fetcher: typeof fetch = fetch): Promise<Models> {
  const [rules, text] = await Promise.all([
    fetchJson('weights/rules.json', fetcher),
    fetchJson('weights/text-model.json', fetcher),
  ]);
  return { scoring: parseScoring(rules), textModel: parseTextModel(text) };
}

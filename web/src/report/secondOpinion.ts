// The text model's view, shown beside the rule score and never mixed into it.

import { scoreText, type TextModel } from '../model/textModel';
import type { Band } from '../rules/types';
import type { SecondOpinion } from './types';

export function buildSecondOpinion(model: TextModel, text: string, band: Band): SecondOpinion {
  const { probability, topWords } = scoreText(model, text);
  const flagged = probability >= model.threshold;
  return {
    percent: Math.round(probability * 100),
    summary: flagged ? 'The wording resembles scam messages it learned from.' : 'The wording does not closely resemble scam messages it learned from.',
    words: topWords,
    // Disagreement is worth saying out loud: one of the two is wrong.
    disagreement:
      flagged === (band !== 'Low')
        ? null
        : 'The rules and the text model disagree about this message. Do not rely on either: verify it yourself.',
  };
}

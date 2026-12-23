// Turns results.json (written only by ml/evaluate.py) into tables for the
// "How well it works" page. No number on that page is typed by hand.

export interface MetricTable {
  caption: string;
  headings: string[];
  rows: string[][];
}

export interface Accuracy {
  summary: string;
  tables: MetricTable[];
  failures: string[];
}

interface Group {
  n: number;
  recall: number | null;
  false_positive_rate: number | null;
}

export interface Results {
  generated: string;
  site_version: string;
  test_size: number;
  scams: number;
  genuine: number;
  models: { name: string; recall: number; false_positive_rate: number; precision_high: number | null; pr_auc: number }[];
  confusion: Record<'scam' | 'genuine', Record<'Low' | 'Medium' | 'High', number>>;
  by_language: Record<string, Group>;
  by_category: Record<string, Group>;
  failures: { id: string; label: string; band: string; language: string; category: string; rules: string[]; reason: string }[];
}

const NOT_MEASURED: Accuracy = {
  summary:
    'Not yet measured. The labelled message set is still being collected, so there are no accuracy numbers to show. Treat every score as a list of warning signs, not a tested prediction.',
  tables: [],
  failures: [],
};

const percent = (value: number | null) => (value === null ? 'n/a' : `${Math.round(value * 100)}%`);

function groupTable(caption: string, groups: Record<string, Group>): MetricTable {
  return {
    caption,
    headings: ['Group', 'Messages', 'Scams caught', 'Genuine marked High'],
    rows: Object.entries(groups).map(([name, g]) => [name, String(g.n), percent(g.recall), percent(g.false_positive_rate)]),
  };
}

export function buildAccuracy(data: unknown): Accuracy {
  const results = data as Results | null;
  if (!results?.models || !results.confusion) return NOT_MEASURED;
  return {
    summary: `Measured on ${results.generated} with ${results.test_size} messages kept aside and never used for training: ${results.scams} scams and ${results.genuine} genuine.`,
    tables: [
      {
        caption: 'Results on the test set',
        headings: ['Version', 'Scams caught (Medium or High)', 'Genuine marked High', 'High that really were scams', 'PR-AUC'],
        rows: results.models.map((m) => [m.name, percent(m.recall), percent(m.false_positive_rate), percent(m.precision_high), m.pr_auc.toFixed(2)]),
      },
      {
        caption: `Confusion matrix for the version on this site (${results.site_version})`,
        headings: ['Actually', 'Low', 'Medium', 'High'],
        rows: (['scam', 'genuine'] as const).map((label) => {
          const row = results.confusion[label];
          return [label, String(row.Low), String(row.Medium), String(row.High)];
        }),
      },
      groupTable('By language, version on this site', results.by_language),
      groupTable('By category, version on this site', results.by_category),
    ],
    failures: results.failures.map(
      (f) => `A ${f.label} ${f.category} message (${f.language}) was rated ${f.band}. ${f.reason || 'Reason not yet written up.'}`,
    ),
  };
}

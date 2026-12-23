// Reads text from a screenshot, entirely in the browser. The image is never
// uploaded, and the engine and language files come from this site (see
// scripts/copy-ocr-assets.mjs), not from a CDN.

export type OcrProgress = (percent: number) => void;

export async function readScreenshot(image: File, onProgress: OcrProgress): Promise<string> {
  // Loaded only when someone picks a screenshot: it is several megabytes.
  const { createWorker, OEM } = await import('tesseract.js');
  const base = new URL(`${import.meta.env.BASE_URL}ocr/`, location.href).href;
  const worker = await createWorker(['eng', 'urd'], OEM.LSTM_ONLY, {
    workerPath: `${base}worker.min.js`,
    corePath: base,
    langPath: base,
    workerBlobURL: false,
    logger: (message) => {
      if (message.status === 'recognizing text') onProgress(Math.round(message.progress * 100));
    },
  });
  try {
    const { data } = await worker.recognize(image);
    return data.text.trim();
  } finally {
    await worker.terminate();
  }
}

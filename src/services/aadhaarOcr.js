import { createWorker } from 'tesseract.js';

/**
 * Free, autonomous, privacy-first in-browser Aadhaar OCR auto-vetting.
 * Runs locally inside the business owner's browser using Tesseract.js:
 *  - Extracts text from the uploaded Aadhaar front image
 *  - Compares the entered Owner Name against the name detected on the Aadhaar card
 *  - Never requires any paid server or external OCR API
 *  - Only verification status & matched name metadata need to be saved (no raw unmasked Aadhaar stored)
 */

const HONORIFICS = new Set([
  'shri',
  'smt',
  'mr',
  'mrs',
  'ms',
  'miss',
  'dr',
  'prof',
  'kumari',
  'kumar',
  'bhai',
  'ben',
  'ji',
]);

function normalizeNameTokens(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !HONORIFICS.has(t));
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

function tokenSimilarity(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const dist = levenshtein(a, b);
  return 1 - dist / Math.max(a.length, b.length);
}

/**
 * Evaluates raw OCR text against the entered Owner Name.
 * Exported separately so it can also be unit-tested cleanly.
 */
export function evaluateAadhaarOcrText(rawOcrText, ownerName) {
  const ownerTokens = normalizeNameTokens(ownerName);
  if (ownerTokens.length === 0) {
    return {
      verified: false,
      confidence: 0,
      matchedTokens: [],
      last4Digits: '',
      isAadhaarDocument: false,
      reason: 'Please enter a valid Owner Full Name before running Aadhaar verification.',
    };
  }

  const cleanedOcr = String(rawOcrText || '')
    .toLowerCase()
    .replace(/\r?\n/g, ' ');

  // Extract words from OCR output
  const ocrWords = cleanedOcr
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);

  // Check if the document looks like an Indian Aadhaar Card
  const aadhaarCues = [
    'government of india',
    'unique identification',
    'uidai',
    'aadhaar',
    'dob',
    'year of birth',
    'yob',
    'male',
    'female',
    'address',
    's/o',
    'd/o',
    'w/o',
    'c/o',
  ];
  const cueHits = aadhaarCues.filter((cue) => cleanedOcr.includes(cue)).length;
  const aadhaarNumMatch = rawOcrText.match(/(?:\d{4}|[xX*]{4})[\s-]*(?:\d{4}|[xX*]{4})[\s-]*(\d{4})/);
  const last4Digits = aadhaarNumMatch ? aadhaarNumMatch[1] : '';
  const isAadhaarDocument = cueHits >= 1 || Boolean(aadhaarNumMatch);

  // Match each owner name token against OCR words (fuzzy threshold >= 0.78 handles minor OCR noise)
  const matchedTokens = [];
  let similaritySum = 0;

  for (const oToken of ownerTokens) {
    let bestSim = 0;
    for (const w of ocrWords) {
      const sim = tokenSimilarity(oToken, w);
      if (sim > bestSim) bestSim = sim;
      if (bestSim === 1) break;
    }
    if (bestSim >= 0.78) {
      matchedTokens.push(oToken);
      similaritySum += bestSim;
    }
  }

  const matchRatio = matchedTokens.length / ownerTokens.length;
  const avgSim = matchedTokens.length > 0 ? similaritySum / ownerTokens.length : 0;
  const confidence = Math.round(avgSim * 100);

  // Require all tokens for 1-2 word names, or at least 75% (min 2 tokens) for longer 3+ word names
  const namePassed =
    ownerTokens.length <= 2
      ? matchedTokens.length === ownerTokens.length
      : matchRatio >= 0.75 || matchedTokens.length >= 2 && matchRatio >= 0.66;

  if (!namePassed) {
    return {
      verified: false,
      confidence,
      matchedTokens,
      last4Digits,
      isAadhaarDocument,
      reason:
        matchedTokens.length > 0
          ? `Only matched "${matchedTokens.join(' ')}" on the card. Full owner name "${ownerName}" must match the uploaded Aadhaar card.`
          : `Could not match owner name "${ownerName}" on the uploaded Aadhaar image. Please upload a clear, well-lit photo of the Aadhaar front side where your full name is clearly readable.`,
    };
  }

  if (!isAadhaarDocument) {
    return {
      verified: false,
      confidence,
      matchedTokens,
      last4Digits,
      isAadhaarDocument: false,
      reason:
        'Owner name was found, but the uploaded image did not appear to be a valid Aadhaar card. Please upload the front side of your Aadhaar card (you may mask the first 8 digits).',
    };
  }

  return {
    verified: true,
    confidence,
    matchedTokens,
    last4Digits,
    isAadhaarDocument: true,
    reason: `Owner name "${ownerName}" verified successfully against uploaded Aadhaar card (${confidence}% match).`,
  };
}

/**
 * Runs Tesseract OCR directly in the browser on an uploaded Aadhaar image File.
 */
export async function verifyAadhaarImage(imageFile, ownerName, onProgress) {
  if (!imageFile) {
    throw new Error('Please upload your Aadhaar card image first.');
  }

  let worker;
  try {
    if (onProgress) onProgress(10, 'Initializing local OCR engine...');
    worker = await createWorker('eng', 1, {
      logger: (m) => {
        if (m.status === 'recognizing text' && onProgress) {
          onProgress(20 + Math.round((m.progress || 0) * 70), 'Reading name from Aadhaar card...');
        }
      },
    });

    const imageUrl = URL.createObjectURL(imageFile);
    try {
      const {
        data: { text },
      } = await worker.recognize(imageUrl);
      if (onProgress) onProgress(95, 'Matching owner name...');
      const evaluation = evaluateAadhaarOcrText(text, ownerName);
      if (onProgress) onProgress(100, 'Verification complete');
      return {
        ...evaluation,
        ocrPreview: text.slice(0, 350),
      };
    } finally {
      URL.revokeObjectURL(imageUrl);
    }
  } finally {
    if (worker) {
      await worker.terminate();
    }
  }
}

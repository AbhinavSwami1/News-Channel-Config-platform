const { GoogleGenerativeAI } = require('@google/generative-ai');
const config = require('../config');

const MODEL_CANDIDATES = ['gemini-flash-lite-latest', 'gemini-flash-latest'];
const BATCH_SIZE = 3;
const MAX_RETRIES_PER_MODEL = 2; // stop retrying the same model after this many quota hits

function getClient() {
  if (!config.geminiApiKey) {
    throw new Error('GEMINI_API_KEY not set in .env. Get a free key at https://aistudio.google.com/apikey');
  }
  return new GoogleGenerativeAI(config.geminiApiKey);
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function extractRetryDelaySeconds(errMessage) {
  const match = errMessage.match(/retryDelay":"(\d+(?:\.\d+)?)s/);
  return match ? Math.ceil(parseFloat(match[1])) : null;
}

function isQuotaError(errMessage) {
  return errMessage.includes('429') || errMessage.includes('quota');
}

function buildBatchPrompt(urls, categories) {
  return `You are classifying ${urls.length} news videos into exactly ONE category each from this list:
${categories.map((c, i) => `${i + 1}. ${c}`).join('\n')}

Category definitions:
- Speech: A single person delivering a formal address/speech
- Interview: One-on-one or small group conversation, host asking questions to a guest
- Special Report: In-depth investigative or feature journalism piece on a specific topic
- News Bulletin: A rapid roundup of multiple news headlines/stories in one video
- Discussion Show: Multiple panelists/guests debating or discussing a topic with a host
- Press Conference: An official speaking to media, taking questions from reporters

Watch each of the ${urls.length} videos provided (in the same order they are given) and respond with ONLY a JSON array, one object per video, in this exact format, nothing else:
[
  {"category": "<exact category name or null>", "confidence": "<high|medium|low>", "reason": "<one short sentence>"},
  ...
]

The array must have exactly ${urls.length} objects, in the same order as the videos were provided.`;
}

async function classifyBatchOfUrls(urls, categories, genAI, modelIndex = 0, retryCount = 0) {
  if (modelIndex >= MODEL_CANDIDATES.length) {
    console.log('[gemini-classifier] All models exhausted, returning unmatched for this batch');
    return urls.map(url => ({
      url, suggested_category: null, confidence: 'low', reason: 'All Gemini models exhausted their free tier quota for today.', error: true
    }));
  }

  const modelName = MODEL_CANDIDATES[modelIndex];
  const model = genAI.getGenerativeModel({ model: modelName });

  const parts = urls.map(url => ({ fileData: { fileUri: url, mimeType: 'video/*' } }));
  parts.push({ text: buildBatchPrompt(urls, categories) });

  try {
    const result = await model.generateContent(parts);
    const text = result.response.text().trim();
    const cleaned = text.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
    const parsed = JSON.parse(cleaned);

    if (!Array.isArray(parsed) || parsed.length !== urls.length) {
      throw new Error(`Expected ${urls.length} results, got ${Array.isArray(parsed) ? parsed.length : 'non-array'}`);
    }

    return urls.map((url, i) => ({
      url,
      suggested_category: parsed[i]?.category || null,
      confidence: parsed[i]?.confidence || 'low',
      reason: parsed[i]?.reason || '',
      model_used: modelName
    }));
  } catch (err) {
    const errMessage = err.message || '';

    if (isQuotaError(errMessage)) {
      if (retryCount >= MAX_RETRIES_PER_MODEL) {
        console.log(`[gemini-classifier] ${modelName} hit quota ${retryCount} times, moving to next model`);
        return classifyBatchOfUrls(urls, categories, genAI, modelIndex + 1, 0);
      }

      const retrySeconds = extractRetryDelaySeconds(errMessage);
      if (retrySeconds !== null && retrySeconds <= 65) {
        console.log(`[gemini-classifier] ${modelName} quota hit, retrying in ${retrySeconds}s (attempt ${retryCount + 1}/${MAX_RETRIES_PER_MODEL})`);
        await sleep((retrySeconds + 1) * 1000);
        return classifyBatchOfUrls(urls, categories, genAI, modelIndex, retryCount + 1);
      }

      console.log(`[gemini-classifier] ${modelName} quota exceeded, moving to next model`);
      return classifyBatchOfUrls(urls, categories, genAI, modelIndex + 1, 0);
    }

    console.log(`[gemini-classifier] Batch error on ${modelName}: ${errMessage}`);
    return urls.map(url => ({
      url, suggested_category: null, confidence: 'low', reason: `Batch error: ${errMessage}`, error: true
    }));
  }
}

async function classifyBatch(videoUrls, categories, onProgress) {
  const genAI = getClient();
  const results = [];
  const delayMs = 4500;

  const batches = [];
  for (let i = 0; i < videoUrls.length; i += BATCH_SIZE) {
    batches.push(videoUrls.slice(i, i + BATCH_SIZE));
  }

  for (let b = 0; b < batches.length; b++) {
    console.log(`[gemini-classifier] Processing batch ${b + 1}/${batches.length}`);
    const batchResults = await classifyBatchOfUrls(batches[b], categories, genAI);
    results.push(...batchResults);
    if (onProgress) onProgress(results.length, videoUrls.length);
    if (b < batches.length - 1) await sleep(delayMs);
  }

  return results;
}

module.exports = { classifyBatch };

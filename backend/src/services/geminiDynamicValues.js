const { GoogleGenerativeAI } = require('@google/generative-ai');
const config = require('../config');
const categoriesRepo = require('../db/repositories/categoriesRepo');
const samplesRepo = require('../db/repositories/samplesRepo');

const MODEL_CANDIDATES = ['gemini-flash-lite-latest', 'gemini-flash-latest'];

function getClient() {
  if (!config.geminiApiKey) {
    throw new Error('GEMINI_API_KEY not set in .env');
  }
  return new GoogleGenerativeAI(config.geminiApiKey);
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function gatherSampleSummaries(clientId) {
  const categories = await categoriesRepo.getCategoriesForClient(clientId);
  const summaries = [];

  for (const cat of categories) {
    const rawSamples = await samplesRepo.getSamplesForCategory(cat.id);
    const samples = rawSamples.map(samplesRepo.toEffectiveView);
    for (const s of samples) {
      if (s.extraction_status !== 'success') continue;
      summaries.push({
        category: cat.category_name,
        title: s.effective.title || '',
        description: (s.effective.description || '').slice(0, 300)
      });
    }
  }

  return summaries;
}

function buildPrompt(clientName, summaries) {
  const sampleText = summaries
    .slice(0, 20)
    .map((s, i) => `${i + 1}. [${s.category}] Title: "${s.title}"${s.description ? `\n   Description: "${s.description}"` : ''}`)
    .join('\n');

  return `You are analyzing a news channel called "${clientName}" based on ${summaries.length} sample videos below. Infer the channel's profile and respond with ONLY a JSON object, nothing else.

Sample videos:
${sampleText}

Respond with this exact JSON structure:
{
  "discussion_type": "<one or two words describing the dominant content style, e.g. News, Entertainment, Sports>",
  "media_outlet_type": "<e.g. TV News Network, Digital News Channel, Regional News Outlet>",
  "region": "<country or region this channel primarily covers, e.g. India, US, UK>",
  "audience": "<one or two words, e.g. General, Regional, Youth>",
  "content_type": "<e.g. News, Entertainment, Sports, Politics>",
  "entertainment_show_type": "<if applicable, else '-'>",
  "style": "<tone/style in a few words, e.g. Fast-paced breaking news, Investigative, Formal>",
  "content_description": "<one sentence describing the typical viewer, e.g. 'viewers interested in regional news, politics and current affairs'>",
  "confidence": "<high|medium|low based on how many samples you had to infer from>"
}`;
}

async function suggestDynamicValues(clientId, clientName, modelIndex = 0) {
  const summaries = await gatherSampleSummaries(clientId);
  if (summaries.length === 0) {
    return { hasSamples: false, message: 'No successfully analyzed samples yet. Add YouTube samples first.' };
  }

  const genAI = getClient();
  const prompt = buildPrompt(clientName, summaries);

  if (modelIndex >= MODEL_CANDIDATES.length) {
    throw new Error('All Gemini models exhausted their free tier quota for today.');
  }

  const modelName = MODEL_CANDIDATES[modelIndex];
  const model = genAI.getGenerativeModel({ model: modelName });

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    const cleaned = text.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
    const parsed = JSON.parse(cleaned);

    return {
      hasSamples: true,
      total_samples_analyzed: summaries.length,
      model_used: modelName,
      suggestions: parsed
    };
  } catch (err) {
    const errMessage = err.message || '';
    if (errMessage.includes('429') || errMessage.includes('quota') || errMessage.includes('403')) {
      if (modelIndex + 1 < MODEL_CANDIDATES.length) {
        return suggestDynamicValues(clientId, clientName, modelIndex + 1);
      }
      throw new Error('Gemini free tier quota exceeded for today. Try again later.');
    }
    throw new Error(`Could not get AI suggestions: ${errMessage}`);
  }
}

module.exports = { suggestDynamicValues };

const { execFile } = require('child_process');
const config = require('../config');
const { classifyBatch } = require('./geminiClassifier');

const ROUND_SIZE = 15;   // how many items to fetch per backfill round
const MAX_ROUNDS = 3;    // safety cap -- up to 45 videos + 45 shorts total
const MIN_EACH = 2;      // minimum videos AND shorts required per category

function normalizeChannelUrl(url, type) {
  let clean = url.trim().replace(/\/$/, '');
  if (type === 'shorts') return clean + '/shorts';
  return clean + '/videos';
}

// Fetches items [start, start+limit-1] (1-indexed, matches yt-dlp --playlist-start/-end)
function listChannelVideoUrls(channelUrl, type, start, limit) {
  return new Promise((resolve, reject) => {
    const normalizedUrl = normalizeChannelUrl(channelUrl, type);
    const end = start + limit - 1;
    const args = ['--flat-playlist', '--dump-json', '--no-warnings', '--playlist-start', String(start), '--playlist-end', String(end), normalizedUrl];

    execFile(config.ytDlpPath, args, { maxBuffer: 1024 * 1024 * 20, timeout: 60000 }, (err, stdout) => {
      if (err) return reject(new Error(`Channel ${type} scan failed: ${err.message}`));
      try {
        const lines = stdout.trim().split('\n').filter(Boolean);
        resolve(lines.map(line => {
          const v = JSON.parse(line);
          return {
            video_id: v.id,
            title: v.title || '(no title)',
            url: v.url || `https://www.youtube.com/watch?v=${v.id}`,
            thumbnail: v.thumbnails?.length ? v.thumbnails[v.thumbnails.length - 1].url : null,
            duration_seconds: v.duration || null,
            source_type: type
          };
        }));
      } catch (parseErr) {
        reject(new Error(`Failed to parse ${type} list: ${parseErr.message}`));
      }
    });
  });
}

// True once every category has at least MIN_EACH classified videos AND MIN_EACH shorts.
function categoriesSatisfied(items, categories) {
  const videos = items.filter(i => i.source_type === 'videos');
  const shorts = items.filter(i => i.source_type === 'shorts');
  for (const cat of categories) {
    const vCount = videos.filter(v => v.suggested_category === cat).length;
    const sCount = shorts.filter(v => v.suggested_category === cat).length;
    if (vCount < MIN_EACH || sCount < MIN_EACH) return false;
  }
  return true;
}

async function scanChannelWithGemini(channelUrl, categories, onProgress) {
  let videoCursor = 1;
  let shortsCursor = 1;
  let videosExhausted = false;
  let shortsExhausted = false;
  let allItems = [];

  for (let round = 0; round < MAX_ROUNDS; round++) {
    // Stop early once every category has enough videos AND shorts.
    if (round > 0 && categoriesSatisfied(allItems, categories)) {
      console.log(`[channel-scan] all categories satisfied after round ${round}, stopping backfill`);
      break;
    }
    if (videosExhausted && shortsExhausted) {
      console.log(`[channel-scan] channel exhausted after round ${round}, stopping backfill`);
      break;
    }

    if (round > 0) console.log(`[channel-scan] round ${round + 1}: backfilling more videos/shorts for underfilled categories`);

    const [newVideos, newShorts] = await Promise.all([
      videosExhausted ? Promise.resolve([]) : listChannelVideoUrls(channelUrl, 'videos', videoCursor, ROUND_SIZE).catch(() => []),
      shortsExhausted ? Promise.resolve([]) : listChannelVideoUrls(channelUrl, 'shorts', shortsCursor, ROUND_SIZE).catch(() => [])
    ]);

    if (newVideos.length < ROUND_SIZE) videosExhausted = true;
    if (newShorts.length < ROUND_SIZE) shortsExhausted = true;
    videoCursor += ROUND_SIZE;
    shortsCursor += ROUND_SIZE;

    const newItems = [...newVideos, ...newShorts];
    if (newItems.length === 0) break;

    const urls = newItems.map(v => v.url);
    const classifications = await classifyBatch(urls, categories, onProgress);
    const classificationByUrl = {};
    for (const c of classifications) classificationByUrl[c.url] = c;

    const classified = newItems.map(item => ({
      ...item,
      suggested_category: classificationByUrl[item.url]?.suggested_category || null,
      confidence: classificationByUrl[item.url]?.confidence || 'low',
      reason: classificationByUrl[item.url]?.reason || ''
    }));

    allItems.push(...classified);
  }

  if (allItems.length === 0) throw new Error('No videos or shorts found for this channel. Check the URL.');

  return allocateMinimumPerCategory(allItems, categories, MIN_EACH);
}

// Ensures each category gets at least `minEach` from videos AND `minEach` from shorts.
// Fairness fix: leftovers are distributed in EMPTY-FIRST rounds -- every category with
// zero items gets one before any category gets a second, so no category is starved
// just because it comes later in the array.
function allocateMinimumPerCategory(items, categories, minEach) {
  const videos = items.filter(i => i.source_type === 'videos');
  const shorts = items.filter(i => i.source_type === 'shorts');

  const assigned = new Set();
  const perCategoryCount = {};
  categories.forEach(c => perCategoryCount[c] = { videos: 0, shorts: 0 });

  function fillPass(pool, key) {
    for (const cat of categories) {
      const matches = pool.filter(v => v.suggested_category === cat && !assigned.has(v.video_id));
      for (const m of matches) {
        if (perCategoryCount[cat][key] >= minEach) break;
        assigned.add(m.video_id);
        perCategoryCount[cat][key]++;
      }
    }
  }

  fillPass(videos, 'videos');
  fillPass(shorts, 'shorts');

  function distributeFair(pool, key) {
    const leftovers = pool.filter(i => !assigned.has(i.video_id));
    let leftoverIndex = 0;

    let madeProgress = true;
    while (madeProgress && leftoverIndex < leftovers.length) {
      madeProgress = false;
      for (const cat of categories) {
        if (perCategoryCount[cat][key] >= minEach) continue;
        if (leftoverIndex >= leftovers.length) break;
        const item = leftovers[leftoverIndex++];
        assigned.add(item.video_id);
        perCategoryCount[cat][key]++;
        if (!item.suggested_category) item.suggested_category = cat;
        item.auto_distributed = true;
        madeProgress = true;
      }
    }

    while (leftoverIndex < leftovers.length) {
      let assignedThisRound = false;
      for (const cat of categories) {
        if (perCategoryCount[cat][key] >= minEach * 2) continue;
        if (leftoverIndex >= leftovers.length) break;
        const item = leftovers[leftoverIndex++];
        assigned.add(item.video_id);
        perCategoryCount[cat][key]++;
        if (!item.suggested_category) item.suggested_category = cat;
        item.auto_distributed = true;
        assignedThisRound = true;
      }
      if (!assignedThisRound) break;
    }
  }

  distributeFair(videos, 'videos');
  distributeFair(shorts, 'shorts');

  return items.filter(i => assigned.has(i.video_id));
}

module.exports = { scanChannelWithGemini };

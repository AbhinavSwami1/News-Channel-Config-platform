const { execFile } = require('child_process');
const config = require('../config');

function extractVideoId(url) {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/live\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

function extractHashtags(text) {
  if (!text) return [];
  const matches = text.match(/#[\w]+/g);
  return matches ? [...new Set(matches)] : [];
}

function detectOrientation(raw, url) {
  const isShortsUrl = /youtube\.com\/shorts\//.test(url);
  const width = raw.width;
  const height = raw.height;
  if (width && height) {
    if (height > width) return 'vertical';
    if (width > height) return 'horizontal';
  }
  if (isShortsUrl) return 'vertical';
  return 'horizontal';
}

function runYtDlp(url) {
  return new Promise((resolve, reject) => {
    const path = require('path');
    const fs = require('fs');
    // Local dev: secrets/youtube_cookies.txt in the repo (gitignored).
    // Render production: Render's "Secret Files" feature mounts files at
    // /etc/secrets/<filename> and doesn't support subfolders in the filename,
    // so the deployed copy lives directly at /etc/secrets/youtube_cookies.txt.
    const candidatePaths = [
      path.join(__dirname, '..', '..', 'secrets', 'youtube_cookies.txt'),
      '/etc/secrets/youtube_cookies.txt'
    ];
    const cookiesPath = candidatePaths.find((p) => fs.existsSync(p));
    const args = ['--dump-json', '--no-warnings', '--skip-download', '--no-playlist'];
    if (cookiesPath) {
      args.push('--cookies', cookiesPath);
    }
    args.push(url);
    execFile(config.ytDlpPath, args, { maxBuffer: 1024 * 1024 * 20, timeout: 30000 }, (err, stdout, stderr) => {
      if (err) return reject(new Error(`yt-dlp failed: ${stderr || err.message}`));
      try {
        resolve(JSON.parse(stdout));
      } catch (parseErr) {
        reject(new Error(`Failed to parse yt-dlp output: ${parseErr.message}`));
      }
    });
  });
}

function getCaptionsSummary(raw) {
  const hasManual = raw.subtitles && Object.keys(raw.subtitles).length > 0;
  const hasAuto = raw.automatic_captions && Object.keys(raw.automatic_captions).length > 0;
  return {
    captions_available: !!(hasManual || hasAuto),
    manual_captions_languages: hasManual ? Object.keys(raw.subtitles) : [],
    auto_captions_languages: hasAuto ? Object.keys(raw.automatic_captions) : []
  };
}

async function analyzeYoutubeUrl(url) {
  const videoId = extractVideoId(url);
  if (!videoId) {
    throw new Error('Could not extract a valid YouTube video ID from this URL');
  }

  try {
    const raw = await runYtDlp(url);
    const captions = getCaptionsSummary(raw);
    const orientation = detectOrientation(raw, url);

    const extracted = {
      video_id: videoId,
      title: raw.title || null,
      description: raw.description || null,
      duration_seconds: raw.duration || null,
      thumbnail_url: raw.thumbnail || null,
      tags: raw.tags || [],
      hashtags: extractHashtags(raw.description),
      channel_name: raw.channel || raw.uploader || null,
      upload_date: raw.upload_date || null,
      view_count: raw.view_count ?? null,
      language: raw.language || null,
      width: raw.width || null,
      height: raw.height || null,
      orientation,
      is_live: raw.is_live || false,
      was_live: raw.was_live || false,
      live_status: raw.live_status || null,
      ...captions,
      extraction_source: 'yt-dlp',
      extracted_at: new Date().toISOString()
    };

    return { status: 'success', videoId, data: extracted };
  } catch (err) {
    try {
      const oembed = await fetchOEmbedFallback(url);
      return {
        status: 'partial',
        videoId,
        data: {
          video_id: videoId,
          title: oembed.title || null,
          thumbnail_url: oembed.thumbnail_url || null,
          channel_name: oembed.author_name || null,
          description: null,
          duration_seconds: null,
          tags: [],
          hashtags: [],
          orientation: /youtube\.com\/shorts\//.test(url) ? 'vertical' : 'horizontal',
          captions_available: false,
          extraction_source: 'oembed_fallback',
          extraction_error: err.message,
          extracted_at: new Date().toISOString()
        }
      };
    } catch (oembedErr) {
      return {
        status: 'failed',
        videoId,
        data: {
          video_id: videoId,
          extraction_source: 'none',
          extraction_error: err.message,
          extracted_at: new Date().toISOString()
        }
      };
    }
  }
}

async function fetchOEmbedFallback(url) {
  const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`;
  const res = await fetch(oembedUrl);
  if (!res.ok) throw new Error('oEmbed fallback failed');
  return res.json();
}

module.exports = { analyzeYoutubeUrl, extractVideoId };

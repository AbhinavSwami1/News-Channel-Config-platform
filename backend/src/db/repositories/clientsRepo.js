const { pool } = require('../index');
const { v4: uuidv4 } = require('uuid');

const DYNAMIC_DEFAULTS = {
  discussion_type: 'News',
  script: 'English (US)',
  media_outlet_type: 'TV News Network',
  region: 'US',
  audience: 'General',
  content_type: 'News',
  entertainment_show_type: '-',
  style: '-',
  caption_char_limit: 70,
  headline_char_limit: 100,
  min_duration_text: 'At least 60 seconds',
  fp_target_duration: '75 Seconds',
  fp_max_duration: '90 Seconds',
  fp_trigger: '90 Seconds',
  denoise_default: 'On',
  blur_bars_9_16: 'Off'
};

async function createClient(data) {
  const id = uuidv4();
  const name = data.name;
  const language = data.language || null;
  const metadata_language = data.metadata_language || null;
  const vertical_duration = data.vertical_duration || null;
  const horizontal_duration = data.horizontal_duration || null;
  const hashtag_count = data.hashtag_count ?? null;
  const keyword_count = data.keyword_count ?? null;
  const descriptor_word_count = data.descriptor_word_count ?? null;
  const status = data.status || 'draft';
  const brand_name = data.brand_name || data.name || null;
  const discussion_type = data.discussion_type || DYNAMIC_DEFAULTS.discussion_type;
  const script = data.script || DYNAMIC_DEFAULTS.script;
  const media_outlet_type = data.media_outlet_type || DYNAMIC_DEFAULTS.media_outlet_type;
  const content_description = data.content_description || null;
  const region = data.region || DYNAMIC_DEFAULTS.region;
  const audience = data.audience || DYNAMIC_DEFAULTS.audience;
  const content_type = data.content_type || DYNAMIC_DEFAULTS.content_type;
  const entertainment_show_type = data.entertainment_show_type || DYNAMIC_DEFAULTS.entertainment_show_type;
  const style = data.style || DYNAMIC_DEFAULTS.style;
  const caption_char_limit = data.caption_char_limit ?? DYNAMIC_DEFAULTS.caption_char_limit;
  const headline_char_limit = data.headline_char_limit ?? DYNAMIC_DEFAULTS.headline_char_limit;
  const min_duration_text = data.min_duration_text || DYNAMIC_DEFAULTS.min_duration_text;
  const fp_target_duration = data.fp_target_duration || DYNAMIC_DEFAULTS.fp_target_duration;
  const fp_max_duration = data.fp_max_duration || DYNAMIC_DEFAULTS.fp_max_duration;
  const fp_trigger = data.fp_trigger || DYNAMIC_DEFAULTS.fp_trigger;
  const denoise_default = data.denoise_default || DYNAMIC_DEFAULTS.denoise_default;
  const blur_bars_9_16 = data.blur_bars_9_16 || DYNAMIC_DEFAULTS.blur_bars_9_16;

  const res = await pool.query(`
    INSERT INTO clients (
      id, name, language, metadata_language,
      vertical_duration, horizontal_duration,
      hashtag_count, keyword_count, descriptor_word_count,
      status,
      brand_name, discussion_type, script, media_outlet_type, content_description,
      region, audience, content_type, entertainment_show_type, style,
      caption_char_limit, headline_char_limit, min_duration_text,
      fp_target_duration, fp_max_duration, fp_trigger,
      denoise_default, blur_bars_9_16
    ) VALUES (
      $1, $2, $3, $4,
      $5, $6,
      $7, $8, $9,
      $10,
      $11, $12, $13, $14, $15,
      $16, $17, $18, $19, $20,
      $21, $22, $23,
      $24, $25, $26,
      $27, $28
    ) RETURNING *
  `, [
    id, name, language, metadata_language,
    vertical_duration, horizontal_duration,
    hashtag_count, keyword_count, descriptor_word_count,
    status,
    brand_name, discussion_type, script, media_outlet_type, content_description,
    region, audience, content_type, entertainment_show_type, style,
    caption_char_limit, headline_char_limit, min_duration_text,
    fp_target_duration, fp_max_duration, fp_trigger,
    denoise_default, blur_bars_9_16
  ]);

  return res.rows[0] || null;
}

async function getAllClients() {
  const res = await pool.query('SELECT * FROM clients ORDER BY created_at DESC');
  return res.rows;
}

async function getClientById(id) {
  const res = await pool.query('SELECT * FROM clients WHERE id = $1', [id]);
  return res.rows[0] || null;
}

async function updateClient(id, data) {
  const existing = await getClientById(id);
  if (!existing) return null;

  const merged = { ...existing, ...data };

  const res = await pool.query(`
    UPDATE clients SET
      name = $1,
      language = $2,
      metadata_language = $3,
      vertical_duration = $4,
      horizontal_duration = $5,
      hashtag_count = $6,
      keyword_count = $7,
      descriptor_word_count = $8,
      metadata_style_notes = $9,
      status = $10,
      brand_name = $11,
      discussion_type = $12,
      script = $13,
      media_outlet_type = $14,
      content_description = $15,
      region = $16,
      audience = $17,
      content_type = $18,
      entertainment_show_type = $19,
      style = $20,
      caption_char_limit = $21,
      headline_char_limit = $22,
      min_duration_text = $23,
      fp_target_duration = $24,
      fp_max_duration = $25,
      fp_trigger = $26,
      denoise_default = $27,
      blur_bars_9_16 = $28,
      updated_at = NOW()
    WHERE id = $29
    RETURNING *
  `, [
    merged.name,
    merged.language ?? null,
    merged.metadata_language ?? null,
    merged.vertical_duration ?? null,
    merged.horizontal_duration ?? null,
    merged.hashtag_count ?? null,
    merged.keyword_count ?? null,
    merged.descriptor_word_count ?? null,
    merged.metadata_style_notes ?? null,
    merged.status || 'draft',
    merged.brand_name ?? null,
    merged.discussion_type ?? null,
    merged.script ?? null,
    merged.media_outlet_type ?? null,
    merged.content_description ?? null,
    merged.region ?? null,
    merged.audience ?? null,
    merged.content_type ?? null,
    merged.entertainment_show_type ?? null,
    merged.style ?? null,
    merged.caption_char_limit ?? null,
    merged.headline_char_limit ?? null,
    merged.min_duration_text ?? null,
    merged.fp_target_duration ?? null,
    merged.fp_max_duration ?? null,
    merged.fp_trigger ?? null,
    merged.denoise_default ?? null,
    merged.blur_bars_9_16 ?? null,
    id
  ]);

  return res.rows[0] || null;
}

async function deleteClient(id) {
  const res = await pool.query('DELETE FROM clients WHERE id = $1', [id]);
  return res.rowCount > 0;
}

module.exports = {
  createClient,
  getAllClients,
  getClientById,
  updateClient,
  deleteClient
};


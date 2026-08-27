const { db } = require('../index');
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

function createClient(data) {
  const id = uuidv4();
  const stmt = db.prepare(`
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
      @id, @name, @language, @metadata_language,
      @vertical_duration, @horizontal_duration,
      @hashtag_count, @keyword_count, @descriptor_word_count,
      @status,
      @brand_name, @discussion_type, @script, @media_outlet_type, @content_description,
      @region, @audience, @content_type, @entertainment_show_type, @style,
      @caption_char_limit, @headline_char_limit, @min_duration_text,
      @fp_target_duration, @fp_max_duration, @fp_trigger,
      @denoise_default, @blur_bars_9_16
    )
  `);
  stmt.run({
    id,
    name: data.name,
    language: data.language || null,
    metadata_language: data.metadata_language || null,
    vertical_duration: data.vertical_duration || null,
    horizontal_duration: data.horizontal_duration || null,
    hashtag_count: data.hashtag_count ?? null,
    keyword_count: data.keyword_count ?? null,
    descriptor_word_count: data.descriptor_word_count ?? null,
    status: data.status || 'draft',
    brand_name: data.brand_name || data.name || null,
    discussion_type: data.discussion_type || DYNAMIC_DEFAULTS.discussion_type,
    script: data.script || DYNAMIC_DEFAULTS.script,
    media_outlet_type: data.media_outlet_type || DYNAMIC_DEFAULTS.media_outlet_type,
    content_description: data.content_description || null,
    region: data.region || DYNAMIC_DEFAULTS.region,
    audience: data.audience || DYNAMIC_DEFAULTS.audience,
    content_type: data.content_type || DYNAMIC_DEFAULTS.content_type,
    entertainment_show_type: data.entertainment_show_type || DYNAMIC_DEFAULTS.entertainment_show_type,
    style: data.style || DYNAMIC_DEFAULTS.style,
    caption_char_limit: data.caption_char_limit ?? DYNAMIC_DEFAULTS.caption_char_limit,
    headline_char_limit: data.headline_char_limit ?? DYNAMIC_DEFAULTS.headline_char_limit,
    min_duration_text: data.min_duration_text || DYNAMIC_DEFAULTS.min_duration_text,
    fp_target_duration: data.fp_target_duration || DYNAMIC_DEFAULTS.fp_target_duration,
    fp_max_duration: data.fp_max_duration || DYNAMIC_DEFAULTS.fp_max_duration,
    fp_trigger: data.fp_trigger || DYNAMIC_DEFAULTS.fp_trigger,
    denoise_default: data.denoise_default || DYNAMIC_DEFAULTS.denoise_default,
    blur_bars_9_16: data.blur_bars_9_16 || DYNAMIC_DEFAULTS.blur_bars_9_16
  });
  return getClientById(id);
}

function getAllClients() {
  return db.prepare(`SELECT * FROM clients ORDER BY created_at DESC`).all();
}

function getClientById(id) {
  return db.prepare(`SELECT * FROM clients WHERE id = ?`).get(id);
}

function updateClient(id, data) {
  const existing = getClientById(id);
  if (!existing) return null;

  const merged = { ...existing, ...data };
  db.prepare(`
    UPDATE clients SET
      name = @name,
      language = @language,
      metadata_language = @metadata_language,
      vertical_duration = @vertical_duration,
      horizontal_duration = @horizontal_duration,
      hashtag_count = @hashtag_count,
      keyword_count = @keyword_count,
      descriptor_word_count = @descriptor_word_count,
      metadata_style_notes = @metadata_style_notes,
      status = @status,
      brand_name = @brand_name,
      discussion_type = @discussion_type,
      script = @script,
      media_outlet_type = @media_outlet_type,
      content_description = @content_description,
      region = @region,
      audience = @audience,
      content_type = @content_type,
      entertainment_show_type = @entertainment_show_type,
      style = @style,
      caption_char_limit = @caption_char_limit,
      headline_char_limit = @headline_char_limit,
      min_duration_text = @min_duration_text,
      fp_target_duration = @fp_target_duration,
      fp_max_duration = @fp_max_duration,
      fp_trigger = @fp_trigger,
      denoise_default = @denoise_default,
      blur_bars_9_16 = @blur_bars_9_16,
      updated_at = datetime('now')
    WHERE id = @id
  `).run({ ...merged, id });

  return getClientById(id);
}

function deleteClient(id) {
  const result = db.prepare(`DELETE FROM clients WHERE id = ?`).run(id);
  return result.changes > 0;
}

module.exports = {
  createClient,
  getAllClients,
  getClientById,
  updateClient,
  deleteClient
};

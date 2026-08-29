const archiver = require('archiver');
const PDFDocument = require('pdfkit');
const config = require('../config');

const clientsRepo = require('../db/repositories/clientsRepo');
const categoriesRepo = require('../db/repositories/categoriesRepo');
const samplesRepo = require('../db/repositories/samplesRepo');
const assetsRepo = require('../db/repositories/assetsRepo');
const referenceRepo = require('../db/repositories/referenceSamplesRepo');
const { computeCompletionStatus } = require('./completionStatus');
const { downloadFileBuffer } = require('./supabaseStorage');
const { registerFonts, useFontFor, getTextOptions } = require('./pdfFonts');

async function buildClientConfig(clientId) {
  const client = await clientsRepo.getClientById(clientId);
  if (!client) return null;

  const clientCategories = await categoriesRepo.getCategoriesForClient(clientId);
  const categories = [];
  for (const cat of clientCategories) {
    const rawSamples = await samplesRepo.getSamplesForCategory(cat.id);
    const samples = rawSamples.map(samplesRepo.toEffectiveView);
    categories.push({
      category_name: cat.category_name,
      samples
    });
  }

  const rawAssets = await assetsRepo.getAssetsForClient(clientId);
  const assets = rawAssets.map(a => ({
    asset_type: a.asset_type,
    original_name: a.original_name,
    file_path: a.file_path,
    mime_type: a.mime_type,
    size_bytes: a.size_bytes,
    uploaded_at: a.uploaded_at
  }));

  const referenceSamplesUsed = {};
  for (const cat of clientCategories) {
    const rawRef = await referenceRepo.getReferenceSamplesByCategory(cat.category_name);
    referenceSamplesUsed[cat.category_name] = rawRef.map(referenceRepo.toParsedView);
  }

  const status = await computeCompletionStatus(clientId);

  return {
    exported_at: new Date().toISOString(),
    client: {
      id: client.id,
      name: client.name,
      language: client.language,
      metadata_language: client.metadata_language,
      vertical_duration: client.vertical_duration,
      horizontal_duration: client.horizontal_duration,
      hashtag_count: client.hashtag_count,
      keyword_count: client.keyword_count,
      descriptor_word_count: client.descriptor_word_count,
      metadata_style_notes: client.metadata_style_notes,
      status: client.status,
      created_at: client.created_at,
      updated_at: client.updated_at
    },
    dynamic_values: {
      brand_name: client.brand_name,
      discussion_type: client.discussion_type,
      script: client.script,
      media_outlet_type: client.media_outlet_type,
      content_description: client.content_description,
      region: client.region,
      audience: client.audience,
      content_type: client.content_type,
      entertainment_show_type: client.entertainment_show_type,
      style: client.style,
      caption_char_limit: client.caption_char_limit,
      headline_char_limit: client.headline_char_limit,
      min_duration_text: client.min_duration_text,
      fp_target_duration: client.fp_target_duration,
      fp_max_duration: client.fp_max_duration,
      fp_trigger: client.fp_trigger,
      denoise_default: client.denoise_default,
      blur_bars_9_16: client.blur_bars_9_16
    },
    categories,
    assets,
    reference_samples_by_category: referenceSamplesUsed,
    completion_status: status
  };
}

const DYNAMIC_LABELS = {
  brand_name: 'Brand Name',
  discussion_type: 'Discussion Type',
  script: 'Script',
  media_outlet_type: 'Media Outlet Type',
  content_description: 'Content Description',
  region: 'Region',
  audience: 'Audience',
  content_type: 'Content Type',
  entertainment_show_type: 'Entertainment Show Type',
  style: 'Style',
  caption_char_limit: 'TV Caption Character Limit',
  headline_char_limit: 'Headline Character Limit',
  min_duration_text: 'Min KM Duration',
  fp_target_duration: 'FP Target Duration',
  fp_max_duration: 'FP Max Duration',
  fp_trigger: 'FP Trigger',
  denoise_default: 'Denoise By Default',
  blur_bars_9_16: '9/16 Blur Bars'
};

function drawSectionHeading(doc, text) {
  doc.moveDown(1);
  doc.fontSize(14);
  const script = useFontFor(doc, text, 'bold');
  doc.fillColor('#111827').text(text);
  const lineY = doc.y + 2;
  doc.moveTo(doc.page.margins.left, lineY).lineTo(doc.page.width - doc.page.margins.right, lineY)
    .strokeColor('#e5e7eb').lineWidth(1).stroke();
  doc.moveDown(0.5);
}

function drawKeyValueRow(doc, label, value) {
  const displayValue = (value === null || value === undefined || value === '') ? '-' : String(value);
  const startX = doc.page.margins.left;
  const startY = doc.y;
  const labelText = label + ':  ';

  doc.fontSize(9).font('Helvetica-Bold').fillColor('#6b7280');
  doc.text(labelText, startX, startY);
  const labelWidth = doc.widthOfString(labelText);
  const labelBottomY = doc.y;

  const script = useFontFor(doc, displayValue, 'regular');
  doc.fontSize(8);
  doc.fillColor('#111827');
  const valueX = startX + labelWidth;
  const valueWidth = doc.page.width - doc.page.margins.right - valueX;
  doc.text(displayValue, valueX, startY, { width: valueWidth });
  const valueBottomY = doc.y;
  doc.fontSize(9);

  doc.x = startX;
  doc.y = Math.max(labelBottomY, valueBottomY);
  doc.moveDown(0.25);
}

function buildReportPdfBuffer(configData) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4', bufferPages: true });
    registerFonts(doc);

    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const { client, dynamic_values, categories, assets, completion_status } = configData;

    const title = client.name || 'Channel Report';
    doc.fontSize(20);
    const titleScript = useFontFor(doc, title, 'bold');
    doc.fillColor('#111827').text(title);

    doc.fontSize(10).font('Helvetica').fillColor('#6b7280')
      .text('Channel Configuration Report - generated ' + new Date(configData.exported_at).toLocaleString());
    doc.moveDown(0.5);
    doc.fontSize(11).font('Helvetica-Bold')
      .fillColor(completion_status && completion_status.overall_complete ? '#15803d' : '#b45309')
      .text(completion_status && completion_status.overall_complete ? 'COMPLETE - Fully Configured' : 'IN PROGRESS - Onboarding');

    drawSectionHeading(doc, 'Core Info');
    drawKeyValueRow(doc, 'Language', client.language);
    drawKeyValueRow(doc, 'Metadata Language', client.metadata_language);
    drawKeyValueRow(doc, 'Vertical Video Duration', client.vertical_duration);
    drawKeyValueRow(doc, 'Horizontal Key-Moment Duration', client.horizontal_duration);
    drawKeyValueRow(doc, 'Number of Hashtags', client.hashtag_count);
    drawKeyValueRow(doc, 'Number of Keywords', client.keyword_count);
    drawKeyValueRow(doc, 'Descriptor Word Count', client.descriptor_word_count);

    drawSectionHeading(doc, 'Dynamic Values');
    for (const key of Object.keys(DYNAMIC_LABELS)) {
      drawKeyValueRow(doc, DYNAMIC_LABELS[key], dynamic_values[key]);
    }

    drawSectionHeading(doc, 'Categories and Samples');
    if (!categories || categories.length === 0) {
      doc.fontSize(9).font('Helvetica').fillColor('#6b7280').text('No categories configured yet.');
    } else {
      for (const cat of categories) {
        const catLine = cat.category_name + '  (' + cat.samples.length + ' sample' + (cat.samples.length === 1 ? '' : 's') + ')';
        doc.fontSize(11);
        const catScript = useFontFor(doc, cat.category_name, 'bold');
        doc.fillColor('#111827').text(catLine);
        doc.moveDown(0.2);
        if (cat.samples.length === 0) {
          doc.fontSize(9).font('Helvetica').fillColor('#b45309').text('  No samples added.');
        } else {
          for (const s of cat.samples) {
            const sampleTitle = (s.effective && s.effective.title) || s.youtube_url || '(untitled)';
            const line = '  - ' + sampleTitle;
            doc.fontSize(9);
            const sScript = useFontFor(doc, sampleTitle, 'regular');
            doc.fillColor('#374151').text(line, { width: 480 });
          }
        }
        doc.moveDown(0.4);
      }
    }

    drawSectionHeading(doc, 'Assets Checklist');
    const assetTypes = config.assetTypes || [];
    const assetsByType = {};
    for (const type of assetTypes) assetsByType[type] = [];
    for (const a of assets) {
      if (!assetsByType[a.asset_type]) assetsByType[a.asset_type] = [];
      assetsByType[a.asset_type].push(a);
    }
    for (const type of assetTypes) {
      const files = assetsByType[type] || [];
      const statusText = files.length > 0 ? ('Uploaded (' + files.length + ')') : 'Missing';
      const color = files.length > 0 ? '#15803d' : '#b45309';
      doc.fontSize(9).font('Helvetica-Bold').fillColor('#374151').text(type.replace(/_/g, ' ') + ':  ', { continued: true });
      doc.font('Helvetica').fillColor(color).text(statusText);
      doc.moveDown(0.25);
    }

    doc.end();
  });
}

async function streamClientExportZip(clientId, res) {
  const configData = await buildClientConfig(clientId);
  if (!configData) throw new Error('Client not found');

  const archive = archiver('zip', { zlib: { level: 9 } });
  archive.on('error', (err) => { throw err; });

  const safeName = (configData.client.name || 'client').replace(/[^a-zA-Z0-9_-]/g, '_');
  res.attachment(safeName + '_channel_config_' + Date.now() + '.zip');
  archive.pipe(res);

  archive.append(JSON.stringify(configData, null, 2), { name: 'channel_config.json' });

  const pdfBuffer = await buildReportPdfBuffer(configData);
  archive.append(pdfBuffer, { name: 'channel_report.pdf' });

  for (const asset of configData.assets) {
    if (asset.file_path) {
      try {
        const buffer = await downloadFileBuffer(asset.file_path);
        if (buffer) {
          archive.append(buffer, { name: 'assets/' + asset.asset_type + '/' + asset.original_name });
        }
      } catch (err) {
        console.error(`[export] failed to download asset ${asset.file_path}:`, err.message);
      }
    }
  }

  archive.finalize();
}

async function streamClientReportPdf(clientId, res) {
  const configData = await buildClientConfig(clientId);
  if (!configData) throw new Error('Client not found');

  const safeName = (configData.client.name || 'client').replace(/[^a-zA-Z0-9_-]/g, '_');
  const pdfBuffer = await buildReportPdfBuffer(configData);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="' + safeName + '_report_' + Date.now() + '.pdf"');
  res.send(pdfBuffer);
}

module.exports = { buildClientConfig, streamClientExportZip, streamClientReportPdf };

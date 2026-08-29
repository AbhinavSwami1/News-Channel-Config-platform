const config = require('../config');
const clientsRepo = require('../db/repositories/clientsRepo');
const categoriesRepo = require('../db/repositories/categoriesRepo');
const samplesRepo = require('../db/repositories/samplesRepo');
const assetsRepo = require('../db/repositories/assetsRepo');

async function computeCompletionStatus(clientId) {
  const client = await clientsRepo.getClientById(clientId);
  if (!client) return null;

  // --- Core info fields ---
  const coreFields = [
    { key: 'language', label: 'Language' },
    { key: 'metadata_language', label: 'Metadata Language' },
    { key: 'vertical_duration', label: 'Vertical Video Duration' },
    { key: 'horizontal_duration', label: 'Horizontal Key-Moment Duration' },
    { key: 'hashtag_count', label: 'Number of Hashtags' },
    { key: 'keyword_count', label: 'Number of Keywords' },
    { key: 'descriptor_word_count', label: 'Descriptor Word Count' }
  ];
  const coreInfo = coreFields.map(f => {
    const value = client[f.key];
    const complete = value !== null && value !== undefined && value !== '';
    return { ...f, value, complete };
  });
  const coreInfoComplete = coreInfo.every(f => f.complete);

  // --- Categories & samples ---
  const clientCategories = await categoriesRepo.getCategoriesForClient(clientId);
  const categories = [];
  for (const cat of clientCategories) {
    const samples = await samplesRepo.getSamplesForCategory(cat.id);
    const count = samples.length;
    const required = config.minSamplesPerCategory;
    const complete = count >= required;
    categories.push({
      category_id: cat.id,
      category_name: cat.category_name,
      sample_count: count,
      required,
      complete,
      label: `${cat.category_name} ${count}/${required} ${complete ? '✓' : '⚠️'}`
    });
  }
  const anyCategoriesSelected = categories.length > 0;
  const categoriesComplete = anyCategoriesSelected && categories.every(c => c.complete);

  // --- Assets ---
  const allAssets = await assetsRepo.getAssetsForClient(clientId);
  const assetsByType = {};
  for (const type of config.assetTypes) assetsByType[type] = [];
  for (const asset of allAssets) assetsByType[asset.asset_type].push(asset);

  const assetLabels = {
    horizontal_thumbnail_psd: 'Horizontal Thumbnail',
    vertical_thumbnail_psd: 'Vertical Thumbnail',
    thumbnail_guidelines: 'Thumbnail Guidelines',
    jacket: 'Jackets',
    overlay: 'Overlays',
    motion_graphic: 'Motion Graphics',
    font: 'Fonts',
    other: 'Other Branding Assets'
  };

  const assets = config.assetTypes.map(type => {
    const count = assetsByType[type].length;
    const complete = count > 0;
    const label = assetLabels[type] || type;
    return {
      asset_type: type,
      label,
      count,
      complete,
      status_label: `${label} ${complete ? 'Uploaded ✓' : 'Missing ⚠️'}`
    };
  });
  const assetsComplete = assets.every(a => a.complete);

  // --- Overall ---
  const overallComplete = coreInfoComplete && categoriesComplete && assetsComplete;

  return {
    client_id: clientId,
    client_name: client.name,
    overall_complete: overallComplete,
    core_info: { fields: coreInfo, complete: coreInfoComplete },
    categories: { items: categories, complete: categoriesComplete, any_selected: anyCategoriesSelected },
    assets: { items: assets, complete: assetsComplete }
  };
}

module.exports = { computeCompletionStatus };


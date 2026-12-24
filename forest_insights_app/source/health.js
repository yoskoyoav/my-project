// Forest health: degeneration, damaged trees and invasive species.
// The survey writes "אין" for a stand that was checked and had no finding, so
// it always has to be treated as "nothing", never as a value of its own.
const LEVELS = ['אין', 'זניח', 'מועט', 'בינוני', 'גבוה', 'גבוה מאוד'];
// The highest level gets its own sentence only from this share of the forest.
const MIN_HIGHLIGHT_PCT = 3;

const DAMAGE_FIELDS = {
  DeadTreesPercent: 'מתים',
  InclinedTreesPercent: 'נטויים',
  BrokenTreesPercent: 'שבורים',
  BrurntTreesPercent: 'שרופים', // spelled this way in the survey layer
};

const area = (f) => f.attributes?.Dunam || 0;
const sumArea = (stands) => stands.reduce((s, f) => s + area(f), 0);
const toPct = (part, total) => total > 0 ? Math.round((part / total) * 100) : 0;
const levelOf = (value) => String(value ?? '').replace(/\s*\(.*$/, '').trim(); // "בינוני (33%-10%)" -> "בינוני"
const hasFinding = (value) => !['', 'אין'].includes(levelOf(value));

const rank = (totals) => Object.entries(totals).sort((a, b) => b[1] - a[1]).map(([name]) => name);

// "גזעים דקים ביחס לגובה - בינוני (33%-10%), כותרת דלילה - אין" -> the first type
// only. Type names can contain commas, so the level is the separator. The dash
// and the range are sometimes missing in the survey.
const TYPE_WITH_LEVEL = /(.+?)[\s-]+(זניח|מועט|בינוני|גבוה מאוד|גבוה|אין)(?:\s*\([^)]*\)+)?\s*(?:,\s*|$)/g;
const degenerationTypes = (desc) => [...new Set(
  [...String(desc || '').matchAll(TYPE_WITH_LEVEL)]
    .filter(m => m[2] !== 'אין').map(m => m[1].replace(/\s*\(.*$/, '').trim())
)];

// "שיטה כחלחלה - מוקד קטן, אילנתה בלוטית - מוקד גדול" -> [name, focus size] pairs.
const invasiveFindings = (desc) => String(desc || '').split(',').map(s => s.trim()).filter(s => s && s !== 'אין')
  .map(s => /^(.*?)[\s-]*(מוקד .*)$/.exec(s)?.slice(1) || [s, '']).filter(([name]) => name);

function indexMetrics(features, field, totalArea) {
  const areas = {};
  features.forEach(f => {
    const level = levelOf(f.attributes?.[field]);
    if (level) areas[level] = (areas[level] || 0) + area(f);
  });
  const levels = LEVELS.filter(l => areas[l] > 0).map(level => ({ level, area: areas[level], percentage: toPct(areas[level], totalArea) }));
  const stands = features.filter(f => hasFinding(f.attributes?.[field]));
  const affectedArea = sumArea(stands);
  const found = levels.filter(l => l.level !== 'אין').sort((a, b) => b.area - a.area);
  const common = found.filter((l, i) => i === 0 || l.percentage > 0).slice(0, 2);
  const highest = [...found].sort((a, b) => LEVELS.indexOf(b.level) - LEVELS.indexOf(a.level))
    .find(l => l.percentage >= MIN_HIGHLIGHT_PCT);
  return {
    stands, levels, common, area: affectedArea, percentage: toPct(affectedArea, totalArea),
    highest: highest && !common.includes(highest) ? highest : null,
  };
}

export function analyzeHealth(features) {
  const totalArea = sumArea(features);
  const { stands: degStands, ...degeneration } = indexMetrics(features, 'DegenerationIndex', totalArea);
  const { stands: harmStands, ...harm } = indexMetrics(features, 'TreeHarmIndex', totalArea);

  const typeAreas = {};
  degStands.forEach(f => degenerationTypes(f.attributes.VitalForest_desc).forEach(t => { typeAreas[t] = (typeAreas[t] || 0) + area(f); }));
  degeneration.types = rank(typeAreas).slice(0, 2);

  const damageAreas = {};
  harmStands.forEach(f => Object.entries(DAMAGE_FIELDS).forEach(([field, name]) => {
    if (hasFinding(f.attributes[field])) damageAreas[name] = (damageAreas[name] || 0) + area(f);
  }));
  harm.types = rank(damageAreas).slice(0, 2);
  harm.hasTypeFields = features.some(f => Object.keys(DAMAGE_FIELDS).some(field => f.attributes?.[field] != null));

  const harmed = new Set(harmStands);
  const overlapPct = toPct(sumArea(degStands.filter(f => harmed.has(f))), degeneration.area);

  const speciesStands = {}, focusSizes = {};
  let invasiveStands = 0;
  features.forEach(f => {
    const findings = invasiveFindings(f.attributes?.InvasiveSpecies_desc);
    if (findings.length) invasiveStands++;
    new Set(findings.map(([name]) => name)).forEach(name => { speciesStands[name] = (speciesStands[name] || 0) + 1; });
    findings.forEach(([, size]) => { if (size) focusSizes[size] = (focusSizes[size] || 0) + 1; });
  });

  return {
    degeneration, harm, overlapPct,
    overlapDesc: overlapPct >= 70 ? 'לרוב' : overlapPct >= 40 ? 'חלקית' : null,
    invasive: { stands: invasiveStands, topSpecies: rank(speciesStands)[0] || null, topFocusSize: rank(focusSizes)[0] || null },
  };
}

const pctText = (pct) => pct > 0 ? `${pct}%` : 'פחות מ-1%';

const shareOfForest = (pct, finding) => {
  const relative = pct === 100 ? 'בכל שטח היער' : pct > 50 ? 'ברוב שטח היער' : pct >= 45 ? 'בכמחצית משטח היער' : pct >= 30 && pct <= 36 ? 'בכשליש משטח היער' : pct >= 23 && pct <= 27 ? 'בכרבע משטח היער' : null;
  if (relative) return `${relative} נצפו ${finding} (${pct}%)`;
  return `${pct > 0 ? `ב-${pct}%` : 'בפחות מ-1%'} משטח היער נצפו ${finding}`;
};

const indexSentences = (metrics, finding, withLevelPct) => {
  const levels = metrics.common.map(l => withLevelPct ? `${l.level} (${pctText(l.percentage)})` : l.level);
  const text = `${shareOfForest(metrics.percentage, finding)}, ${levels.length > 1 ? 'לרוב ' : ''}במדד ${levels.join(' ו')}.`;
  return metrics.highest ? `${text} ב-${metrics.highest.percentage}% נצפה מדד ${metrics.highest.level}.` : text;
};

const degenerationTypesSentence = ({ types }) =>
  types.length > 1 ? ` ההתנוונויות הנפוצות ביותר הן ${types.join(' ו')}.`
    : types.length === 1 ? ` ההתנוונות הנפוצה ביותר היא ${types[0]}.` : '';

const hasNoData = (metrics) => metrics.levels.length === 0;

export function buildDegenerationInsight({ degeneration }, withLevelPct = true) {
  if (hasNoData(degeneration)) return 'לא נמצאו נתוני התנוונות בקובץ.';
  if (!degeneration.area) return 'לא נצפו סימני התנוונות ביער.';
  return indexSentences(degeneration, 'התנוונויות', withLevelPct) + degenerationTypesSentence(degeneration);
}

export function buildHarmInsight({ harm }, withLevelPct = true) {
  if (hasNoData(harm)) return 'לא נמצאו נתוני עצים פגועים בקובץ.';
  if (!harm.area) return 'לא נצפו עצים פגועים ביער.';
  const types = harm.types.length ? ` רוב התצפיות הן של עצים ${harm.types.join(' ו')}.` : '';
  return indexSentences(harm, 'עצים פגועים', withLevelPct) + types;
}

export function buildHealthSummary(health) {
  const sentences = [buildDegenerationInsight(health, false), buildHarmInsight(health, false)];
  if (health.harm.area > 0 && health.overlapDesc) {
    sentences.push(`האזורים בהם נצפו התנוונויות ובהם נצפו עצים פגועים הם חופפים ${health.overlapDesc}.`);
  }
  const { stands, topSpecies, topFocusSize } = health.invasive;
  if (stands === 1) {
    sentences.push(`בנוסף, בעומד אחד דווח על הימצאות של מין פולש: ${topSpecies}${topFocusSize ? `, ב${topFocusSize}` : ''}.`);
  } else if (stands > 1) {
    sentences.push(`בנוסף, ב-${stands} עומדים דווח על הימצאות של מינים פולשים${topFocusSize ? `, לרוב ב${topFocusSize}` : ''}, כאשר המין הנפוץ ביותר הוא ${topSpecies}.`);
  }
  return sentences.join(' ');
}

export const invasiveNote = ({ invasive }) => invasive.stands > 0
  ? 'המידע על מינים פולשים נלקח משכבת העומדים, שבה הנתון הוא מיצוע של כמה נקודות מדגם לעומד. אין מידע נקודתי על מיקום המוקדים.'
  : null;

export const damageTypesNote = ({ harm }) => harm.area > 0 && !harm.hasTypeFields
  ? 'סוגי הפגיעה (מתים, נטויים, שבורים, שרופים) חסרים בקובץ של היער הזה, ויוצגו אחרי המרה חוזרת מה-GDB.'
  : null;

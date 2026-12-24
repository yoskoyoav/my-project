import { useState, useMemo, useEffect } from "react";
import { Sparkles, TrendingUp, Copy, Check, AlertTriangle, BarChart3, Trees, RefreshCw, Search, ArrowRight } from "lucide-react";
import { Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, LabelList, ResponsiveContainer } from "recharts";
import { DISTRICTS, extractForestName, forestNameFromFile, listForests, loadForest } from "./forests.js";
import { askModel, ModelSettings } from "./model.jsx";
import ProgressBar from "./ProgressBar.jsx";
import { ForestWarnings } from "./ForestWarnings.jsx";

// A wider, more distinguishable hue set for multi-category charts (pie, CoverType bars) —
// an all-green palette reads fine for two or three slices but gets hard to tell
// apart past that, especially in a pie.
const PALETTE = ['#16a34a', '#0ea5e9', '#d97706', '#dc2626', '#7c3aed', '#0d9488', '#a16207', '#db2777'];
// A single blue-family ramp for the species chart, distinct from PALETTE above it,
// so the two stacked charts don't read as "the same chart twice" at a glance.
const SPECIES_BLUES = ['#0c4a6e', '#0369a1', '#0284c7', '#0ea5e9', '#38bdf8', '#7dd3fc'];
const TWO_TONE = ['#16a34a', '#f59e0b'];
const TOOLTIP_STYLE = { borderRadius: 10, border: '1px solid #e5e7eb', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontSize: 12, padding: '8px 12px' };
const AXIS_TICK = { fontSize: 11, fill: '#4b5563' };

const templates = [
  {
    id: 'veg',
    name: 'התפלגות הרכב המינים',
    rules: 'נתח את שדות CoverType, ForestVegForm ו-stringCoverType וצור תובנה לפי הפורמט הבא.\nצור את המשפט הבא המורכב מהצלבת נתונים מהשדות הרלוונטים:\n"תצורת הצומח העיקרית ביער היא {תצורה עיקרית}, המהווה {שטח יחסי} משטח היער. מיני העצים הדומיננטיים הם {מין דומיננטי} ({שטח יחסי}), {מין דומיננטי} ({שטח יחסי}) ו{מין דומיננטי} ({שטח יחסי})."\n\nכללי מילוי:\n- {תצורה עיקרית} = תצורת ForestVegForm עם השטח הגדול ביותר. אם קיימות גם חורש וגם רחבי עלים - אחד ל"רחבי עלים/חורש". תצורות שיחייה, בתה ועשבוני - אגד ל"קומת קרקע".\n- {שטח יחסי} הראשון = אחוז התצורה העיקרית מסך שטח היער, בשפה יחסית.\n- {מין דומיננטי} = מינים לפי CoverType מסודרים לפי גודל שטח. אם הרכב מעורב - פרט מינים מ-stringCoverType. אם הרכב המינים הוא מתת היער - שיחייה/עשבוני אל תציין אותם.\n- {שטח יחסי} של כל מין = אחוז השטח שתופס המין מסך היער, בשפה יחסית.\n\nכללי שפה:\n- שטח יחסי בשפה טבעית: "רוב" >70%, "כמחצית" 40-70%, "שליש" 25-40%, "כרבע" 10-25%\n- לקבוצות קטנות (<25%) - השתמש ב"אחוזים בודדים" ולא במספרים מדויקים\n- כתוב רצף משפטים זורם, ללא כותרות או נקודות'
  },
  {
    id: 'vegform',
    name: 'התפלגות תצורת צומח יערנית',
    rules: 'נתח את שדה ForestVegForm (הגולמי, ללא מיזוג וללא הדרת קומת קרקע — כל הקטגוריות, 100% משטח היער) וצור תובנה לפי הפורמט הבא.\n\nכללי מילוי:\n- מיין את קטגוריות ForestVegForm לפי שטח (אחוז מתוך כלל שטח היער).\n- הקטגוריה הגדולה ביותר: ציין את שמה ואת אחוזה בשפה יחסית.\n- כל קטגוריה נוספת ששטחה 10% ומעלה: ציין את שמה ואת אחוזה, גם היא בשפה יחסית (אותם כללי עיגול בדיוק כמו הקטגוריה הראשונה).\n- כל הקטגוריות ששטחן מתחת ל-10%: מקובצות יחד במשפט נפרד בסוף, כל השמות (לא רק חלקן), בלי לציין אחוז לכל אחת בנפרד — רק לציין שמדובר ב"אחוזים בודדים".\n\nכללי שפה:\n- שפה יחסית לאחוזים: אותם כללים בדיוק שנקבעו לכל שאר התבניות (relPct המאוחד) — אין כלל נפרד לתבנית הזו.\n- רצף משפטים זורם, ללא כותרות או נקודות'
  },
  {
    id: 'structure',
    name: 'מבנה שכבות היער',
    rules: 'נתח את שדה ForestAgeComposition.\nצור תובנה על התפלגות מבנה שכבות היער (חד-שכבתי/דו-שכבתי/רב-שכבתי) באחוזים.\n\nכללים:\n- התייחס רק לערכים שאינם "לא רלוונטי"\n- עגל אחוזים\n- הדגש את מבנה השכבות הנפוץ ביותר\n- אל תוסיף מסקנה או פרשנות מעבר לנתונים (ללא "מה שמצביע על", "מה שמעיד על", "המעיד על" וכו)\n- תאר רק את הנתונים עצמם בצורה עובדתית\n\nבנוסף, הצלבה בין ForestAgeComposition ל-ForestVegForm: לכל קטגוריית מבנה (מהגדול לקטן) - אם "אין קומת עצים", ציין רק אחוז; אחרת ציין אחוז ואת תצורת/תצורות הצומח הדומיננטיות בתוכה.'
  },
  {
    id: 'compare',
    name: 'השוואת תצורות צומח - כלל היער מול שכבה ראשית',
    rules: 'נתח את שדות ForestVegForm, primary_VegForm ו-Dunam וצור תובנה השוואתית.\n\nחשב התפלגות אחוזית (לפי Dunam) בנפרד עבור:\n1. ForestVegForm - תצורת הצומח של כלל היער\n2. primary_VegForm - תצורת הצומח של השכבה הראשית בלבד\n\nפורמט התובנה:\nתאר תחילה את ההתפלגות של כלל היער, ואז הצג כיצד משתנה ההתפלגות בשכבה הראשית - תוך דגש על תצורות שעלו או ירדו באופן משמעותי.\n\nכללי שפה:\n- השתמש בשפה יחסית לערכים גדולים (כמחצית, שליש) ובאחוזים מדויקים לערכים קטנים (<25%)\n- דגש על שינויים - מה עולה ומה יורד בין שתי ההתפלגויות\n- תאר אך ורק את השינויים המספריים בין שתי ההתפלגויות. אסור בהחלט לכתוב כל ביטוי פרשני או מסיק, כולל: "המעידה כי", "המלמדת כי", "מה שמצביע", "מה שמעיד", "מה שמלמד", "כלומר", "כך ש", "ולכן", "דבר המצביע", "דבר המעיד". המשפטים חייבים להכיל אך ורק מספרים ותיאור השינוי.\n- אין לאחד קטגוריות שאינן שייכות יחד (מחטני ורחבי עלים נשארים נפרדים תמיד)\n- רצף משפטים זורם, ללא כותרות'
  },
  {
    id: 'layer',
    name: 'התפלגות השכבה הראשית על פי קומות הגובה',
    rules: 'נתח את שדות primary_ForestLayer ו-Dunam.\nחשב התפלגות primary_ForestLayer לפי שטח באחוזים יחסיים.\nכתוב משפט מסכם בפורמט:\n"מרבית השטח היערני מצוי בקומת הגובה ה{קומה} (כ-X% משטח היער), ולאחריה קומת הגובה ה{קומה} (כ-X%) וקומת הגובה ה{קומה} (כ-X%)."\nכללים:\n- עגל אחוזים למספרים עגולים\n- סדר לפי גודל שטח'
  },
  {
    id: 'layerCover',
    name: 'התפלגות השכבה הראשית על פי כיסוי',
    rules: 'נתח את שדה primary_LayerCover (כיסוי שכבה ראשית) ו-Dunam.\nחשב התפלגות primary_LayerCover לפי שטח באחוזים יחסיים מתוך כלל שטח היער.\n\nכללי מילוי:\n- ציין את קטגוריית הכיסוי הדומיננטית ואת אחוזה.\n- אם היא דומיננטית בבירור (כמו בשאר התבניות - פי 2 מהבאה בתור) - הוסף רק משפט טריילר קצר על הקטגוריה הקטנה ביותר ("רק X% בכיסוי Y"), בלי לפרט את הקטגוריות שבאמצע.\n- אחרת - פרט את 2-3 הקטגוריות המובילות (כמו בתבנית קומות הגובה), עם משפט טריילר לקטגוריה הרביעית אם קיימת.\n\nכללי שפה: אותם כללים בדיוק שנקבעו לכל שאר התבניות (relPct המאוחד, isDominant המאוחד).'
  },
  {
    id: 'ageVeg',
    name: 'התפלגות קבוצות הגיל ותצורות הצומח של השכבה הראשית',
    rules: 'הצלבה בין ActualAgeGroup (מקובץ לקבוצות אם: חדש/צעיר/מתבגר/בוגר/ותיק) ל-primary_VegForm.\n\nכללי מילוי:\n- קבץ את ActualAgeGroup לקבוצת האם שלו (המילה הראשונה בערך, למשל "ותיק (61-75)" -> "ותיק").\n- השמט עומדים ש-primary_VegForm שלהם הוא "חורש" (גיל לא רלוונטי עבורם).\n- לכל קבוצת גיל, פלג לפי primary_VegForm (בדונם, לא אחוזים - כמו בדוגמה).\n\nזוהי תבנית עם גרף בלבד בשלב זה - התובנה הטקסטואלית תיבנה בהמשך.'
  },
  {
    id: 'density',
    name: 'צפיפות היער',
    rules: 'נתח את שדה GeneralDensity.\nצור תובנה על התפלגות הצפיפות באחוזים.\n\nכללים:\n- התייחס רק לערכים שאינם "לא רלוונטי"\n- עגל אחוזים\n- הדגש את הצפיפות הדומיננטית\n- אל תוסיף מסקנה או פרשנות מעבר לנתונים (ללא "מה שמצביע על", "מה שמעיד על", "המעיד על" וכו)\n- תאר רק את הנתונים עצמם בצורה עובדתית'
  },
  {
    id: 'health',
    name: 'מצב בריאות היער',
    rules: 'בריאות היער - ניתוח מלא\n\nשדות:\n1. VitalForest_desc - סוג ההתנוונות\n2. DegenerationIndex - אחוז כיסוי ההתנוונות\n3. TreeHarmIndex - עצים פגועים (ערכים: זניח/מועט/בינוני/גבוה/גבוה מאוד)\n4. DeadTreesPercent - עצים מתים\n5. InvasiveSpecies / InvasiveSpeciesName / Invasive_desc - מינים פולשים\n\nפורמט התובנה הנדרש:\n"ב-{X}% מהיער נצפו התנוונויות בעיקר ב{VitalForest_desc} ובכיסוי {DegenerationIndex}. ב-{X}% מהיער נצפו עצים פגועים בעיקר בכיסוי {TreeHarmIndex}. האזורים בהם נצפו התנוונויות ובהם נצפו עצים פגועים הם חופפים {לרוב/חלקית}. ב-{N} עומדים דווח על הימצאות של מינים פולשים, הנפוצים בהם- {מין1} ו{מין2}."\n\nכללים:\n- אם degPct קרוב לשליש (25-40%) - "בשליש מהיער"\n- topDegSeverity = הערך הדומיננטי של VitalForest_desc לפי שטח\n- topHarmSeverity = הערך הדומיננטי של TreeHarmIndex לפי שטח\n- המילה הנכונה היא תמיד "בכיסוי" – אסור להשתמש ב"בעוצמה", "ברמה", "במדד" או כל מילה אחרת\n- overlapDesc - "לרוב" / "חלקית". אם null - השמט לחלוטין את משפט החפיפה\n- אם harmPct הוא 0 - כתוב "לא נצפו עצים פגועים ביער" והשמט את המשפט השני\n- שפה יחסית לאחוזים: מעל 70% = "רוב", 40-70% = "כמחצית", 25-40% = "כשליש", 60-70% = "כשני שלישים", 10-25% = "כרבע". אל תשתמש במספרים מדויקים עבור ערכים אלו\n- invasiveFociCount - מספר העומדים שדווח בהם על פולשים\n- אם אין מינים פולשים - השמט את המשפט האחרון\n- אסור בהחלט להוסיף מסקנה או פרשנות'
  }
];

const DISTRICT_COLORS = {
  1: { icon: 'text-green-600', tile: 'bg-green-50 border-green-200 enabled:hover:border-green-500', active: 'bg-green-700 border-green-700 text-white' },
  3: { icon: 'text-sky-600', tile: 'bg-sky-50 border-sky-200 enabled:hover:border-sky-500', active: 'bg-sky-700 border-sky-700 text-white' },
  4: { icon: 'text-amber-600', tile: 'bg-amber-50 border-amber-200 enabled:hover:border-amber-500', active: 'bg-amber-700 border-amber-700 text-white' },
};
const NO_DISTRICT_COLORS = { icon: 'text-gray-500', tile: 'bg-gray-50 border-gray-200 enabled:hover:border-gray-500', active: 'bg-gray-700 border-gray-700 text-white' };

// The open forest is kept in the address (#stands_1407_fnl), so the browser's
// back button returns to the forest list and a refresh stays on the same forest.
const hashForPath = (path) => '#' + path.replace(/^json\//, '').replace(/\.json$/i, '');
const decodeForestName = (hash) => {
  try { return decodeURIComponent(hash); } catch { return hash; }
};
const forestInAddress = () => window.location.hash.slice(1);

export default function ForestInsightsAgent() {
  const [view, setView] = useState('report'); // 'report' (default/main) or 'advanced' (free-text side tab)
  const [jsonData, setJsonData] = useState(null);
  const [forestName, setForestName] = useState('');
  const [fullAnalysis, setFullAnalysis] = useState(null);
  const [prompt, setPrompt] = useState('');
  const [insight, setInsight] = useState('');
  const [insightNote, setInsightNote] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedIdx, setCopiedIdx] = useState(null);

  // Forests come from the JSON files in forest_insights_app/json (see forests.js).
  const [forests, setForests] = useState([]);
  const [forestsLoading, setForestsLoading] = useState(true);
  const [forestsError, setForestsError] = useState('');
  const [search, setSearch] = useState('');
  const [district, setDistrict] = useState(''); // '' = all
  const [listProgress, setListProgress] = useState(null);
  const [openForest, setOpenForest] = useState(forestInAddress); // '' = forest list
  const [loadedForest, setLoadedForest] = useState('');
  const [forestProgress, setForestProgress] = useState(null);
  const showInsights = openForest !== '' && openForest === loadedForest;
  const forestLoading = openForest !== '' && !showInsights;

  const refreshForests = async () => {
    setForestsLoading(true);
    setForestsError('');
    setListProgress(null);
    try {
      setForests(await listForests(setListProgress));
    } catch {
      setForestsError('שגיאה בטעינת רשימת היערות. נסה לרענן.');
    } finally {
      setForestsLoading(false);
    }
  };

  useEffect(() => { refreshForests(); }, []);

  useEffect(() => {
    const onHashChange = () => setOpenForest(forestInAddress());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => { window.scrollTo(0, 0); }, [openForest]);

  useEffect(() => {
    if (!forestLoading) return;
    const controller = new AbortController();
    const fileName = decodeForestName(openForest);
    setForestProgress(null);
    setForestsError('');
    (async () => {
      try {
        const data = await loadForest(`json/${openForest}.json`, { onProgress: setForestProgress, signal: controller.signal });
        if (controller.signal.aborted) return;
        applyJsonData(data, forestNameFromFile(fileName));
        setView('report');
        setSearch('');
        setLoadedForest(openForest);
      } catch (err) {
        if (controller.signal.aborted) return;
        setForestsError(`לא ניתן לטעון את "${forestNameFromFile(fileName) || fileName}": ${err.message}`);
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        setOpenForest('');
      }
    })();
    return () => controller.abort();
  }, [openForest]);

  const visibleForests = forests.filter(f => f.label.includes(search.trim()) && (!district || f.district === district));

  const applyJsonData = (data, fallbackName) => {
    setError('');
    setForestName('');
    setFullAnalysis(null);
    setInsight('');
    setInsightNote(null);
    setJsonData(data);
    const features = data.features || [];
    setForestName(extractForestName(data) || fallbackName);
    const allFieldsTrigger = 'covertype הרכב מינים תצורת צומח forestvegform primary_vegform שכבה ראשית השוואה primary_forestlayer קומת גובה primary_layercover actualagegroup density צפיפות מבנה health בריאות התנוונות פולשים';
    setFullAnalysis(analyzeLocally(features, allFieldsTrigger));
  };

  // Exact match, not substring: the previous substring check on 'אחר' was also
  // matching inside legitimate category names like 'מעורב אחר' ("mixed - other",
  // a real ~4-9% category) and silently dropping them from every distribution.
  const isVague = (term) => ['שונות', 'אחרים', 'לא מוגדר', 'לא רלוונטי', 'אחר'].includes((term || '').trim());
  // ForestVegForm values carry a "יער " ("forest ") prefix (e.g. "יער מעורב"),
  // while primary_VegForm values for the same category don't (e.g. "מעורב").
  // Comparisons between the two fields must match on the normalized name or
  // every category except the ones that happen to be identical (like "חורש")
  // silently fails to join and shows as zero.
  const normalizeVegForm = (s) => (s || '').replace(/^יער\s+/, '').trim();

  // ---------------------------------------------------------------------
  // Deterministic computation layer: every number, sort order and field
  // selection happens here in plain JS. Nothing here is left for the LLM
  // to "guess" — this is what previously caused field mix-ups.
  // ---------------------------------------------------------------------
  const analyzeLocally = (features, userPrompt) => {
    const lowerPrompt = userPrompt.toLowerCase();
    const res = {};
    const totalArea = features.reduce((s, f) => s + (f.attributes?.Dunam || 0), 0);

    if (lowerPrompt.includes('covertype') || lowerPrompt.includes('הרכב מינים') || lowerPrompt.includes('תצורת צומח')) {
      const vegDist = {}, coverDist = {}, speciesByCover = {}, speciesDist = {};
      let horeshArea = 0, rachaviArea = 0;
      // Shrubland, low-forest variants, herbaceous, and batha ("ground-layer"
      // stands) ARE part of species composition and count toward the area
      // total, exactly as in the reference report — a stand with no tree
      // canopy is still a real category (e.g. "שיחייה", "בתה"), not something
      // to drop from the denominator. They simply fall through to the same
      // per-stand CoverType bucketing as everything else below.
      let vegTotalArea = 0;
      // "NAME - WEIGHT" pairs, e.g. "אשחר רחב-עלים - 4, אלון מצוי - 6" (weights sum to 10 per stand).
      // Greedy (.*) correctly keeps hyphenated species names intact and only
      // peels off the trailing " - <number>" weight.
      // Spacing around the dash is inconsistent in the source data — usually
      // "name - N" but sometimes "name -N" (no space before the number). \s*
      // on both sides tolerates either, while still correctly handling
      // hyphenated species names like "רחב-עלים": greedy (.*) backtracks to
      // the LAST "- <digits>$" in the string, so an internal hyphen with no
      // trailing number never gets mistaken for the separator.
      const weightPattern = /^(.*)\s*-\s*(\d+(?:\.\d+)?)$/;
      features.forEach(f => {
        const dunam = f.attributes?.Dunam || 0;
        vegTotalArea += dunam;
        // Source: CoverType, not ForestVegForm. CoverType's own values already
        // carry compound labels like "מעורב מחטני - חורש" — anything starting
        // with "מעורב" is an explicitly mixed category and is kept as its own
        // bucket, checked BEFORE the חורש/רחבי/מחטני tests below. Otherwise a
        // value like "מעורב מחטני - חורש" would match .includes('חורש') and
        // get swallowed whole into the pure "חורש" bucket, overstating it.
        let vf = f.attributes?.CoverType || 'לא מוגדר';
        if (vf.startsWith('מעורב')) {
          vegDist[vf] = (vegDist[vf] || 0) + dunam;
        } else if (vf.includes('חורש')) {
          horeshArea += dunam;
        } else if (vf.includes('רחבי')) {
          rachaviArea += dunam;
        } else if (vf.includes('מחטני')) {
          vegDist['יער מחטני'] = (vegDist['יער מחטני'] || 0) + dunam;
        } else {
          vegDist[vf] = (vegDist[vf] || 0) + dunam;
        }

        const ct = f.attributes?.CoverType || 'לא מוגדר';
        const area = f.attributes?.Dunam || 0;
        coverDist[ct] = (coverDist[ct] || 0) + area;

        const st = f.attributes?.stringCoverType || '';
        if (st) {
          const bucket = speciesByCover[ct] || (speciesByCover[ct] = {});
          st.split(',').forEach(part => {
            const m = weightPattern.exec(part.trim());
            if (!m) return;
            const name = m[1].trim();
            const weight = parseFloat(m[2]);
            if (!name || isNaN(weight)) return;
            const contribution = area * (weight / 10);
            bucket[name] = (bucket[name] || 0) + contribution;
            speciesDist[name] = (speciesDist[name] || 0) + contribution;
          });
        }
      });
      // Only combine the label when both PURE (non-מעורב) sources are present.
      if (horeshArea > 0 && rachaviArea > 0) vegDist['יער רחבי עלים / חורש'] = horeshArea + rachaviArea;
      else if (horeshArea > 0) vegDist['חורש'] = horeshArea;
      else if (rachaviArea > 0) vegDist['יער רחבי עלים'] = rachaviArea;
      // % here is of vegTotalArea, which now equals the forest's full area —
      // ground-layer stands (שיחייה/יער נמוך/עשבוני/בתה) are counted like any
      // other category, matching the reference report.
      // NOTE: despite the field name (kept for backward compat with the rest of
      // the file), this is now grouped from CoverType, not ForestVegForm.
      res.vegFormDistribution = Object.entries(vegDist).filter(([f]) => !isVague(f)).map(([form, area]) => ({ form, area, percentage: vegTotalArea > 0 ? Math.round((area / vegTotalArea) * 100) : 0 })).sort((a, b) => b.area - a.area);
      // Primary metric: raw CoverType grouped by area — this is what matches the reference/ground-truth output.
      res.coverTypeDistribution = Object.entries(coverDist).filter(([c]) => !isVague(c)).map(([covertype, area]) => ({ covertype, area, percentage: vegTotalArea > 0 ? Math.round((area / vegTotalArea) * 100) : 0 })).sort((a, b) => b.area - a.area).slice(0, 6);
      // The actual tree species (from stringCoverType, correctly weighted, forest-wide —
      // not scoped to one CoverType category). This is what the "מיני העצים
      // הדומיננטיים" sentence is built from — CoverType itself is already the
      // subject of the previous sentence, so it isn't repeated here.
      const speciesRanked = Object.entries(speciesDist).filter(([s]) => !isVague(s)).map(([species, area]) => ({ species, area, percentage: vegTotalArea > 0 ? Math.round((area / vegTotalArea) * 100) : 0 })).sort((a, b) => b.area - a.area);
      res.speciesDistribution = speciesRanked.slice(0, 6);
      // How much of the forest's species weight isn't covered by the top 6 —
      // shown as its own bar so the chart doesn't look "complete" when it isn't.
      const otherSpeciesArea = speciesRanked.slice(6).reduce((s, x) => s + x.area, 0);
      res.speciesOtherPercentage = vegTotalArea > 0 ? Math.round((otherSpeciesArea / vegTotalArea) * 100) : 0;
      // Secondary, informational only: the species that make up each CoverType category, correctly weighted.
      res.speciesDetail = {};
      res.coverTypeDistribution.forEach(entry => {
        const bucket = speciesByCover[entry.covertype];
        if (!bucket) return;
        const names = Object.entries(bucket).sort((a, b) => b[1] - a[1]).map(([n]) => n);
        if (names.length > 1 || (names.length === 1 && names[0] !== entry.covertype)) {
          res.speciesDetail[entry.covertype] = names.slice(0, 2);
        }
      });
    }

    if (lowerPrompt.includes('forestvegform')) {
      // Raw ForestVegForm, unmerged, nothing excluded — every stand counts,
      // including ground-layer types (שיחייה/עשבוני/בתה). This is a different
      // scope than the "הרכב מינים" template above, which deliberately merges
      // and excludes those — this one is a full accounting of the whole forest.
      const dist = {};
      features.forEach(f => {
        const vf = f.attributes?.ForestVegForm || 'לא מוגדר';
        const a = f.attributes?.Dunam || 0;
        dist[vf] = (dist[vf] || 0) + a;
      });
      res.vegFormRaw = Object.entries(dist).filter(([v]) => !isVague(v)).map(([form, area]) => ({ form, area, percentage: totalArea > 0 ? Math.round((area / totalArea) * 100) : 0 })).sort((a, b) => b.area - a.area);
    }

    if (lowerPrompt.includes('primary_vegform') || lowerPrompt.includes('שכבה ראשית') || lowerPrompt.includes('השוואה')) {
      const fvd = {}, pvd = {};
      features.forEach(f => {
        const fv = f.attributes?.ForestVegForm || 'לא מוגדר';
        const pv = f.attributes?.primary_VegForm || 'לא מוגדר';
        const a = f.attributes?.Dunam || 0;
        fvd[fv] = (fvd[fv] || 0) + a;
        pvd[pv] = (pvd[pv] || 0) + a;
      });
      res.ForestVegForm = Object.entries(fvd).filter(([v]) => !isVague(v)).map(([vegForm, area]) => ({ vegForm, area, percentage: Math.round((area / totalArea) * 100) })).sort((a, b) => b.area - a.area);
      res.primary_VegForm = Object.entries(pvd).filter(([v]) => !isVague(v)).map(([vegForm, area]) => ({ vegForm, area, percentage: Math.round((area / totalArea) * 100) })).sort((a, b) => b.area - a.area);
    }

    if (lowerPrompt.includes('primary_forestlayer') || lowerPrompt.includes('קומת גובה')) {
      const dist = {};
      features.forEach(f => { const l = f.attributes?.primary_ForestLayer || 'לא מוגדר'; dist[l] = (dist[l] || 0) + (f.attributes?.Dunam || 0); });
      // "אין" is a placeholder meaning "no primary layer recorded" — not a real
      // height tier. Left in, it leaked into the sentence as "השכבה הראשית
      // היא האין", which is meaningless.
      res.primary_ForestLayer = Object.entries(dist).filter(([l]) => !isVague(l) && l !== 'אין').map(([layer, area]) => ({ layer, area, percentage: Math.round((area / totalArea) * 100) })).sort((a, b) => b.area - a.area);
    }

    if (lowerPrompt.includes('primary_layercover') || lowerPrompt.includes('כיסוי שכבה ראשית')) {
      const dist2 = {};
      features.forEach(f => { const c = f.attributes?.primary_LayerCover || 'לא מוגדר'; dist2[c] = (dist2[c] || 0) + (f.attributes?.Dunam || 0); });
      res.primary_LayerCover = Object.entries(dist2).filter(([c]) => !isVague(c) && c !== 'אין').map(([cover, area]) => ({ cover, area, percentage: Math.round((area / totalArea) * 100) })).sort((a, b) => b.area - a.area);
    }

    if (lowerPrompt.includes('actualagegroup') || lowerPrompt.includes('קבוצת גיל')) {
      // ActualAgeGroup values are "{parent group} (range)", e.g. "ותיק (61-75)" —
      // the parent bucket is just the leading word. "חורש" is excluded from the
      // vegform breakdown entirely (its age isn't meaningful), and "לא רלוונטי"
      // ages are dropped by the generic isVague filter below.
      const ageOrder = ['חדש', 'צעיר', 'מתבגר', 'בוגר', 'ותיק'];
      const cross = {};
      const vegTotals = {};
      features.forEach(f => {
        const age = f.attributes?.ActualAgeGroup;
        const vf = f.attributes?.primary_VegForm;
        const a = f.attributes?.Dunam || 0;
        if (!age || isVague(age)) return;
        if (!vf || isVague(vf) || vf === 'חורש') return;
        const parent = age.trim().split(' ')[0];
        if (!ageOrder.includes(parent)) return;
        cross[parent] = cross[parent] || {};
        cross[parent][vf] = (cross[parent][vf] || 0) + a;
        vegTotals[vf] = (vegTotals[vf] || 0) + a;
      });
      // Cap the number of stacked series so the chart stays legible — the
      // smaller vegforms get folded into "אחר".
      const topVegForms = Object.entries(vegTotals).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k]) => k);
      const hasOther = Object.keys(vegTotals).length > topVegForms.length;
      // Stands with no valid age or with primary_VegForm "חורש" are left out
      // of the chart entirely (as before) — but the percentages for the
      // stands that DO appear are now out of 100% of THEIR combined area
      // (coveredArea), not of the whole forest, so the visible bars actually
      // sum to 100% instead of silently topping out below it.
      const coveredArea = Object.values(vegTotals).reduce((s, v) => s + v, 0);
      const coveredPct = totalArea > 0 ? Math.round((coveredArea / totalArea) * 100) : 0;
      const toPct = (area) => coveredArea > 0 ? Math.round((area / coveredArea) * 100) : 0;
      const data = ageOrder.filter(g => cross[g]).map(g => {
        const row = { ageGroup: g };
        let otherSum = 0;
        Object.entries(cross[g]).forEach(([vf, area]) => {
          if (topVegForms.includes(vf)) row[vf] = toPct(area);
          else otherSum += area;
        });
        if (hasOther && otherSum > 0) row['אחר'] = toPct(otherSum);
        return row;
      });
      res.ageGroupVegForm = { data, keys: [...topVegForms, ...(hasOther ? ['אחר'] : [])], coveredPercentage: coveredPct };

      // Per age group: its share of the stands with a valid age (coveredArea,
      // same denominator as the chart — not the whole forest, since חורש and
      // no-age stands are excluded from this breakdown entirely), and which
      // vegform dominates *within* that group specifically (% of the group's
      // own area — a different question again).
      res.ageGroupDetail = ageOrder.filter(g => cross[g]).map(g => {
        const groupArea = Object.values(cross[g]).reduce((s, v) => s + v, 0);
        const vfList = Object.entries(cross[g]).map(([form, area]) => ({ form, area, percentage: groupArea > 0 ? Math.round((area / groupArea) * 100) : 0 })).sort((a, b) => b.area - a.area);
        return {
          ageGroup: g,
          percentage: coveredArea > 0 ? Math.round((groupArea / coveredArea) * 100) : 0,
          topVegForm: vfList[0] || null,
        };
      }).sort((a, b) => b.percentage - a.percentage);
    }

    if (lowerPrompt.includes('density') || lowerPrompt.includes('צפיפות') || lowerPrompt.includes('מבנה')) {
      const dd = {}, cd = {};
      features.forEach(f => {
        const d = f.attributes?.GeneralDensity, c = f.attributes?.ForestAgeComposition, a = f.attributes?.Dunam || 0;
        if (d && d !== 'לא רלוונטי') dd[d] = (dd[d] || 0) + a;
        if (c) cd[c] = (cd[c] || 0) + a;
      });
      res.densityDistribution = Object.entries(dd).map(([density, area]) => ({ density, area, percentage: Math.round((area / totalArea) * 100) })).sort((a, b) => b.area - a.area);
      res.compositionDistribution = Object.entries(cd).map(([composition, area]) => ({ composition, area, percentage: Math.round((area / totalArea) * 100) })).sort((a, b) => b.area - a.area);
    }

    if (lowerPrompt.includes('הצלבה')) {
      // Cross-tab: for each ForestAgeComposition bucket, which ForestVegForm
      // values dominate inside it. "אין קומת עצים" stands are always ground
      // cover (בתה/עשבוני/שיחיה) underneath — real data, not noise — so that
      // one bucket is reported by area only, with no vegform breakdown.
      const compArea = {};
      const compVegForm = {};
      features.forEach(f => {
        const comp = f.attributes?.ForestAgeComposition;
        const vf = f.attributes?.ForestVegForm || 'לא מוגדר';
        const a = f.attributes?.Dunam || 0;
        if (!comp || comp === 'לא רלוונטי') return;
        compArea[comp] = (compArea[comp] || 0) + a;
        if (!comp.includes('אין')) {
          const bucket = compVegForm[comp] || (compVegForm[comp] = {});
          bucket[vf] = (bucket[vf] || 0) + a;
        }
      });
      res.structureVegCross = Object.entries(compArea)
        .filter(([c]) => !isVague(c))
        .map(([composition, area]) => {
          const percentage = totalArea > 0 ? Math.round((area / totalArea) * 100) : 0;
          if (composition.includes('אין')) return { composition, percentage, isNoTree: true, topForms: [] };
          const vfList = Object.entries(compVegForm[composition] || {})
            .filter(([v]) => !isVague(v))
            .map(([form, a2]) => ({ form, percentage: area > 0 ? Math.round((a2 / area) * 100) : 0, area: a2 }))
            .sort((a2, b2) => b2.area - a2.area);
          const topForms = vfList.length ? (isDominant(vfList) ? [vfList[0].form] : vfList.slice(0, 2).map(v => v.form)) : [];
          return { composition, percentage, isNoTree: false, topForms };
        })
        .sort((a, b) => b.percentage - a.percentage);
    }

    if (lowerPrompt.includes('health') || lowerPrompt.includes('בריאות') || lowerPrompt.includes('התנוונות') || lowerPrompt.includes('פולשים')) {
      const degStands = features.filter(f => { const di = f.attributes?.DegenerationIndex; const desc = f.attributes?.VitalForest_desc || ''; return (di && di > 0) || (desc && desc !== 'ללא' && desc !== '' && desc !== 'לא רלוונטי'); });
      const degArea = degStands.reduce((s, f) => s + (f.attributes?.Dunam || 0), 0);
      const degPct = totalArea > 0 ? Math.round((degArea / totalArea) * 100) : 0;

      // FIX: VitalForest_desc (the *type* of degeneration) and DegenerationIndex
      // (the *coverage* of it) are two different questions. The previous version
      // merged them into a single "topDegSeverity" value, which is the root cause
      // of the field mix-ups you were seeing. They're now tracked separately.
      //
      // VitalForest_desc values sometimes already carry a coverage-band suffix
      // baked in, e.g. "גזעים דקים ביחס לגובה - בינוני (33%-10%)" — the same
      // "בינוני (33%-10%)" band that DegenerationIndex reports separately. Left
      // in place, that (a) duplicates the coverage clause in the sentence, and
      // (b) splits votes for the same underlying type across near-duplicate
      // strings whenever the coverage differs slightly between stands.
      const stripCoverageSuffix = (s) => (s || '').replace(/\s-\s.+\(\d+%\s*-\s*\d+%\)\s*$/, '').trim();
      const degTypeDist = {};
      const degCoverageDist = {};
      degStands.forEach(f => {
        const desc = stripCoverageSuffix(f.attributes?.VitalForest_desc);
        const di = f.attributes?.DegenerationIndex;
        const a = f.attributes?.Dunam || 0;
        if (desc && desc !== '' && desc !== 'לא רלוונטי') degTypeDist[desc] = (degTypeDist[desc] || 0) + a;
        let covLabel = null;
        if (di !== null && di !== undefined && di !== '' && di !== 'לא רלוונטי') {
          covLabel = typeof di === 'number' ? (di <= 1 ? 'זניח' : di <= 2 ? 'בינוני' : di <= 3 ? 'גבוה' : 'גבוה מאוד') : di;
        }
        if (covLabel) degCoverageDist[covLabel] = (degCoverageDist[covLabel] || 0) + a;
      });
      const topDegType = Object.entries(degTypeDist).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
      const topDegCoverage = Object.entries(degCoverageDist).sort((a, b) => b[1] - a[1])[0]?.[0] || null;

      const harmStands = features.filter(f => { const hi = f.attributes?.TreeHarmIndex; return hi && hi !== 'אין' && hi !== ''; });
      const harmArea = harmStands.reduce((s, f) => s + (f.attributes?.Dunam || 0), 0);
      const harmPct = totalArea > 0 ? Math.round((harmArea / totalArea) * 100) : 0;
      const harmSev = {};
      harmStands.forEach(f => { const hi = f.attributes?.TreeHarmIndex; const a = f.attributes?.Dunam || 0; if (hi) harmSev[hi] = (harmSev[hi] || 0) + a; });
      const topHarmSeverity = Object.entries(harmSev).sort((a, b) => b[1] - a[1])[0]?.[0] || null;

      const degIds = new Set(degStands.map(f => f.attributes?.OBJECTID ?? JSON.stringify(f.attributes)));
      const harmIds = new Set(harmStands.map(f => f.attributes?.OBJECTID ?? JSON.stringify(f.attributes)));
      const overlapArea = features.filter(f => { const id = f.attributes?.OBJECTID ?? JSON.stringify(f.attributes); return degIds.has(id) && harmIds.has(id); }).reduce((s, f) => s + (f.attributes?.Dunam || 0), 0);
      const overlapPct = degArea > 0 ? Math.round((overlapArea / degArea) * 100) : 0;
      const overlapDesc = overlapPct >= 70 ? 'לרוב' : overlapPct >= 40 ? 'חלקית' : null;

      const invasiveFields = ['InvasiveSpecies','InvasiveSpeciesName','Invasive_desc','InvasiveSpecies_desc','invasive'];
      const invasiveCounts = {};
      let invasiveFociCount = 0;
      features.forEach(f => {
        let val = null;
        for (const field of invasiveFields) { const v = f.attributes?.[field]; if (v && v !== '' && v !== 'ללא' && v !== 'לא רלוונטי') { val = v; break; } }
        if (val) { invasiveFociCount++; String(val).split(/[,;/]/).map(s => s.trim()).filter(Boolean).forEach(sp => { invasiveCounts[sp] = (invasiveCounts[sp] || 0) + 1; }); }
      });
      const topInvasive = Object.entries(invasiveCounts).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([name, count]) => ({ name, count }));

      res.healthMetrics = { degArea: Math.round(degArea), degPct, topDegType, topDegCoverage, harmArea: Math.round(harmArea), harmPct, topHarmSeverity, overlapArea: Math.round(overlapArea), overlapPct, overlapDesc, invasiveFociCount, topInvasive };
    }

    if (lowerPrompt.includes('ezorname') || lowerPrompt.includes('אזור')) {
      const dist = {};
      features.forEach(f => { const ez = f.attributes?.EzorName || 'לא מוגדר'; dist[ez] = (dist[ez] || 0) + (f.attributes?.Dunam || 0); });
      res.EzorName = Object.entries(dist).map(([ezor, area]) => ({ ezor, area, percentage: Math.round((area / totalArea) * 100) })).sort((a, b) => b.area - a.area).slice(0, 5);
    }

    res.totalArea = totalArea;
    res.featureCount = features.length;
    return res;
  };

  // ---------------------------------------------------------------------
  // Language layer: relative-language rules encoded exactly once, as pure
  // functions, so the wording is identical for every forest run through
  // the same template — no LLM phrasing variance between runs.
  // ---------------------------------------------------------------------
  // Relative language only for values that are genuinely dominant — everything
  // else gets the exact number, matching what human-written reports actually do.
  const relPct = (pct) => pct > 70 ? 'רוב' : pct >= 58 ? 'למעלה ממחצית' : pct >= 38 ? 'כמחצית' : pct >= 28 ? 'כשליש' : pct >= 18 ? 'כרבע' : `${pct}%`;

  // Fold the forest name into the standard phrases when we have one, instead
  // of always saying "the forest" generically.
  const inYaar = (name) => name ? `ביער ${name}` : 'ביער';
  const miYaar = (name) => name ? `מיער ${name}` : 'מהיער';
  // Generic "A, B ו-C" joiner for lists of any length (the per-template
  // 2/3-item joins elsewhere are hand-written because they're capped at 3;
  // this one is for lists that can run longer, like the ForestVegForm tail).
  const joinHe = (items) => {
    if (items.length === 0) return '';
    if (items.length === 1) return items[0];
    return `${items.slice(0, -1).join(', ')} ו${items[items.length - 1]}`;
  };

  // "Dominant" = the top entry is at least `ratio`x the runner-up. A ratio
  // (not an absolute %) so it fires for 61%/19% and for smaller spreads like
  // 50%/24% alike, without hard-coding a percentage threshold.
  const isDominant = (entries, ratio = 2) =>
    entries.length > 1 && entries[0].percentage >= entries[1].percentage * ratio;

  // ---------------------------------------------------------------------
  // Sentence-assembly layer, one function per template. Each function only
  // fills the fixed skeleton from the template's own "rules" text with the
  // already-computed values above — the LLM is not involved for these five
  // templates at all, so there's nothing left to confuse.
  // ---------------------------------------------------------------------
  const buildVegInsight = (analysis, name) => {
    const veg = analysis.vegFormDistribution || [];
    const species = analysis.speciesDistribution || [];
    if (!veg.length) return 'לא נמצאו נתוני תצורת צומח מספקים בקובץ.';
    const main = veg[0];
    const headline = `${relPct(main.percentage)} משטח היער מתאפיין בהרכב מינים ${main.form}.`;
    if (!species.length) return headline;
    if (isDominant(species)) {
      return `${headline} מין העצים הדומיננטי הוא ${species[0].species} (${species[0].percentage}%).`;
    }
    const top = species.slice(0, 3).map(s => `${s.species} (${s.percentage}%)`);
    const tail = top.length === 3 ? `${top[0]}, ${top[1]} ו${top[2]}` : top.length === 2 ? `${top[0]} ו${top[1]}` : top[0] || '';
    return `${headline}` + (tail ? ` מיני העצים הדומיננטיים הם ${tail}.` : '');
  };

  const ageVegNote = (coveredPct) =>
    `הגרף מציג רק עומדי יער בעלי נתון גיל תקף (${coveredPct}% משטח היער); חורש ועומדים ללא נתון גיל (${100 - coveredPct}%) הושמטו. האחוזים בגרף מחושבים מתוך 100% משטח זה.`;

  const buildVegFormDistInsight = (analysis, name) => {
    const list = analysis.vegFormRaw || [];
    if (!list.length) return 'לא נמצאו נתוני תצורת צומח מספקים בקובץ.';
    const main = list[0];
    let sentence = `תצורות הצומח העיקריות ${inYaar(name)} הן ${main.form}, המהווה ${relPct(main.percentage)} מהיער.`;

    const rest = list.slice(1);
    const significant = rest.filter(x => x.percentage >= 10);
    const tail = rest.filter(x => x.percentage > 0 && x.percentage < 10);

    if (significant.length) {
      const parts = significant.map(x => `${relPct(x.percentage)} ${x.form}`);
      sentence += ` בנוסף, ${joinHe(parts)}.`;
    }
    if (tail.length) {
      sentence += ` אחוזים בודדים נוספים מיוצגים על ידי ${joinHe(tail.map(x => `${x.form} (${x.percentage}%)`))}.`;
    }
    return sentence;
  };

  const buildCompareInsight = (analysis, name) => {
    const full = analysis.ForestVegForm || [];
    const primary = analysis.primary_VegForm || [];
    if (!full.length || !primary.length) return 'לא נמצאו נתונים מספקים להשוואה בין כלל היער לשכבה הראשית.';
    const primaryMap = {};
    primary.forEach(p => { primaryMap[normalizeVegForm(p.vegForm)] = p.percentage; });
    const changes = full
      .map(f => { const key = normalizeVegForm(f.vegForm); return { name: key, fullPct: f.percentage, primaryPct: primaryMap[key], delta: primaryMap[key] - f.percentage }; })
      .filter(c => c.primaryPct !== undefined && Math.abs(c.delta) >= 5)
      .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
      .slice(0, 3);
    const opening = 'לעומת התפלגות תצורת הצומח של כלל היער, בהתפלגות תצורת הצומח של השכבה הראשית';
    if (!changes.length) return `${opening} לא נמצאו שינויים משמעותיים.`;
    // First change gets the full "אחוז היער X" lead-in; from the second change
    // on, just "ה-X" — matching how a human writer drops the repeated phrase.
    const clause = (c, i) => `${i === 0 ? `אחוז היער ${c.name} ` : `ה${c.name} `}${c.delta > 0 ? 'עולה' : 'יורד'} מ-${c.fullPct}% ל-${c.primaryPct}%`;
    if (changes.length === 1) return `${opening} ${clause(changes[0], 0)}.`;
    let sentence = `${opening} ${clause(changes[0], 0)}, בעוד ${clause(changes[1], 1)}.`;
    if (changes.length === 3) sentence += ` ${clause(changes[2], 2)}.`;
    return sentence;
  };

  const buildLayerInsight = (analysis, name) => {
    const layers = analysis.primary_ForestLayer || [];
    if (!layers.length) return 'לא נמצאו נתוני קומות גובה בקובץ.';
    // "קומת קרקע" needs the article on its second word ("קומת הקרקע"), not a
    // generic prefix ("הקומת קרקע" would be wrong) — everything else (בינונית,
    // גבוהה, תמירה) just takes a plain ה- prefix.
    const withDef = (s) => s.startsWith('קומת ') ? `קומת ה${s.slice(5)}` : `ה${s}`;
    const [l1, l2, l3, l4] = layers;
    const base = `רוב השכבות הראשיות ${inYaar(name)} הן בקומת הגובה ${withDef(l1.layer)} (${l1.percentage}% משטח היער)`;
    if (isDominant(layers)) return `${base}.`;
    let s = base;
    if (l2) s += `, ולאחריה קומת הגובה ${withDef(l2.layer)} (${l2.percentage}%)`;
    if (l3) s += ` וקומת הגובה ${withDef(l3.layer)} (${l3.percentage}%)`;
    s += '.';
    if (l4 && l4.percentage > 0) s += ` ב-${l4.percentage}% מהיער השכבה הראשית היא ${withDef(l4.layer)}.`;
    return s;
  };

  const buildLayerCoverInsight = (analysis, name) => {
    const list = analysis.primary_LayerCover || [];
    if (!list.length) return 'לא נמצאו נתוני כיסוי שכבה ראשית בקובץ.';
    // The raw values carry a built-in coverage range, e.g. "בינוני (33%-66%)".
    // That's useful on the chart's axis, but in the sentence it duplicates the
    // actual percentage right next to it — "בכיסוי בינוני (33%-66%) (41%)" reads
    // as the same number twice. Just the plain word in the text.
    const plain = (s) => s.replace(/\s*\([^)]*%[^)]*\)\s*$/, '').trim();
    const [c1, c2, c3, c4] = list;
    const base = `רוב השכבות הראשיות ${inYaar(name)} הן בכיסוי ${plain(c1.cover)} (${c1.percentage}%)`;
    if (isDominant(list)) {
      const last = list[list.length - 1];
      return last.percentage > 0 ? `${base}. רק ${last.percentage}% בכיסוי ${plain(last.cover)}.` : `${base}.`;
    }
    let s = base;
    if (c2) s += `, ולאחריו כיסוי ${plain(c2.cover)} (${c2.percentage}%)`;
    if (c3) s += ` וכיסוי ${plain(c3.cover)} (${c3.percentage}%)`;
    s += '.';
    if (c4 && c4.percentage > 0) s += ` רק ${c4.percentage}% בכיסוי ${plain(c4.cover)}.`;
    return s;
  };

  const buildDensityInsight = (analysis, name) => {
    const density = analysis.densityDistribution || [];
    if (!density.length) return 'לא נמצאו נתוני צפיפות מספקים בקובץ.';
    return `הצפיפות הדומיננטית ${inYaar(name)} היא ${density[0].density} (${density[0].percentage}% משטח היער).`;
  };

  const buildStructureInsight = (analysis, name) => {
    const comp = analysis.compositionDistribution || [];
    if (!comp.length) return 'לא נמצאו נתוני מבנה שכבות מספקים בקובץ.';
    return `מבנה שכבות היער הנפוץ ביותר ${inYaar(name)} הוא ${comp[0].composition} (${comp[0].percentage}%).`;
  };

  const buildStructureVegInsight = (analysis, name) => {
    const cross = (analysis.structureVegCross || []).filter(c => c.percentage > 0);
    if (!cross.length) return 'לא נמצאו נתונים מספקים להצלבה בין מבנה שכבות לתצורת צומח בקובץ.';
    const parts = cross.map(c => {
      if (c.isNoTree) return `${relPct(c.percentage)} מהיער ללא קומת עצים`;
      const detail = c.topForms.length ? ` (לרוב ${joinHe(c.topForms)})` : '';
      return `${relPct(c.percentage)} מהיער במבנה ${c.composition}${detail}`;
    });
    return `${inYaar(name)}, ${joinHe(parts)}.`;
  };

  const buildAgeVegInsight = (analysis, name) => {
    const detail = analysis.ageGroupDetail || [];
    if (!detail.length) return 'לא נמצאו נתוני קבוצות גיל ותצורת צומח מספקים בקובץ.';
    const [g1, g2] = detail;
    let s = `קבוצת הגיל הנפוצה ביותר עבור השכבה הראשית ${inYaar(name)} היא ${g1.ageGroup} (${g1.percentage}%)`;
    if (!isDominant(detail) && g2) s += `, ואחריה ${g2.ageGroup} (${g2.percentage}%)`;
    s += '.';
    if (g1.topVegForm) s += ` בתוך קבוצת הגיל ${g1.ageGroup}, תצורת הצומח הדומיננטית היא ${g1.topVegForm.form}.`;
    return s;
  };

  const buildHealthInsight = (analysis, name) => {
    const h = analysis.healthMetrics;
    if (!h) return 'לא נמצאו נתוני בריאות יער מספקים בקובץ.';
    const sentences = [];
    if (h.degPct > 0) {
      const typePart = h.topDegType ? `בעיקר ב${h.topDegType} ` : '';
      const covPart = h.topDegCoverage ? `ובכיסוי ${h.topDegCoverage}` : '';
      sentences.push((`ב${relPct(h.degPct)} ${miYaar(name)} נצפו התנוונויות ${typePart}${covPart}`).trim() + '.');
    } else {
      sentences.push(`לא נצפו סימני התנוונות ${inYaar(name)}.`);
    }
    if (h.harmPct > 0) {
      sentences.push(`ב${relPct(h.harmPct)} ${miYaar(name)} נצפו עצים פגועים בעיקר בכיסוי ${h.topHarmSeverity}.`);
      if (h.overlapDesc) sentences.push(`האזורים בהם נצפו התנוונויות ובהם נצפו עצים פגועים הם חופפים ${h.overlapDesc}.`);
    } else {
      sentences.push(`לא נצפו עצים פגועים ${inYaar(name)}.`);
    }
    if (h.invasiveFociCount > 0 && h.topInvasive?.length) {
      const names = h.topInvasive.slice(0, 2).map(i => i.name);
      const namesText = names.length === 2 ? `${names[0]} ו${names[1]}` : names[0];
      sentences.push(`ב-${h.invasiveFociCount} עומדים דווח על הימצאות של מינים פולשים, הנפוצים בהם - ${namesText}.`);
    }
    return sentences.join(' ');
  };

  const BUILDERS = { veg: buildVegInsight, vegform: buildVegFormDistInsight, compare: buildCompareInsight, layer: buildLayerInsight, layerCover: buildLayerCoverInsight, ageVeg: buildAgeVegInsight, density: buildDensityInsight, structure: buildStructureInsight, health: buildHealthInsight };

  const buildPrompt = (analysis, userPrompt) => [
    '# Role',
    'אתה סוכן ניתוח מומחה המתמחה ב-GIS, נתוני יערות וניתוח סביבתי.',
    'המשימה שלך היא ליצור תובנה טקסטואלית מקצועית אחת המתארת את היער.',
    '',
    '# Input Data',
    `ביצעתי ניתוח על ${analysis.featureCount} עומדים בשטח כולל של ${Math.round(analysis.totalArea).toLocaleString()} דונם.`,
    'חשוב: כל ה-features יחד מייצגים יער אחד.',
    '',
    'בקשת המשתמש:',
    `"${userPrompt}"`,
    '',
    'תוצאות הניתוח:',
    JSON.stringify(analysis, null, 2),
    '',
    '# Quality Control:',
    '1. אין שמות מינים מעורפלים',
    '2. טרמינולוגיה עקבית ומקצועית',
    '3. עברית מקצועית לאנשי יערנות',
    '4. אחוזים מעוגלים',
    '5. תובנה זורמת - 2-3 משפטים מקסימום',
    '6. אסור בהחלט להוסיף מסקנה או פרשנות (ללא "מה שמצביע על", "מה שמעיד על", "המעיד על", "התפלגות זו מעידה" וכו\')',
    '7. אין לאחד קטגוריות שאינן שייכות יחד (מחטני ורחבי עלים נשארים נפרדים תמיד; חורש ורחבי עלים מאוחדים רק כשהם מופיעים יחד כתצורה אחת בנתונים)',
    '',
    '# כללי דקדוק עברי:',
    '1. זכר/נקבה: יער=זכר, שכבה=נקבה, תצורה=נקבה, אזור=זכר',
    '2. יחיד/רבים: מינים, עצים, עומדים (רבים)',
    '3. התאמת שם תואר: שטח גדול / שכבה גדולה',
    '4. שימוש בסמיכות: מיני העצים',
    '',
    'החזר רק את התובנה הסופית, ללא הסברים או נתונים גולמיים.'
  ].join('\n');

  const analyzeData = async () => {
    if (!jsonData || !prompt) { setError('אנא בחר יער וכתוב שאלה'); return; }
    setLoading(true); setError('');
    try {
      const features = jsonData.features || [];
      const analysis = analyzeLocally(features, prompt);
      // If the prompt is exactly one of the five known templates, skip the LLM
      // entirely and assemble the sentence deterministically. Free-text
      // questions (or an edited template) still go through Claude.
      const matched = templates.find(t => t.rules === prompt);
      let text = (matched && BUILDERS[matched.id])
        ? BUILDERS[matched.id](analysis, forestName)
        : await askModel(buildPrompt(analysis, prompt));
      if (matched?.id === 'structure') text += ' ' + buildStructureVegInsight(analysis, forestName);
      setInsight(text);
      setInsightNote(
        (matched?.id === 'ageVeg' && analysis.ageGroupVegForm) ? ageVegNote(analysis.ageGroupVegForm.coveredPercentage)
        : null
      );
    } catch (err) { setError('שגיאה בניתוח: ' + err.message); }
    finally { setLoading(false); }
  };

  // The 5 known templates never touch the network anymore (see BUILDERS above),
  // so the report is just a derived value — computed the moment a file is loaded.
  const reportResults = useMemo(() => {
    if (!jsonData) return [];
    const features = jsonData.features || [];
    return templates.map(t => {
      try {
        const analysis = analyzeLocally(features, t.rules);
        const text = BUILDERS[t.id] ? BUILDERS[t.id](analysis, forestName) : '';
        const note = (t.id === 'ageVeg' && analysis.ageGroupVegForm) ? ageVegNote(analysis.ageGroupVegForm.coveredPercentage)
          : null;
        // The structure row also carries the structure×vegform cross-tab as a
        // second block, rendered below the chart instead of as its own row.
        const secondaryText = (t.id === 'structure') ? buildStructureVegInsight(analysis, forestName) : null;
        return { id: t.id, name: t.name, text, note, secondaryText, error: null };
      } catch (err) {
        return { id: t.id, name: t.name, text: null, note: null, secondaryText: null, error: err.message };
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jsonData, forestName]);

  const copyText = (text, idx) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  // Same derived numbers the old full-grid charts section used, now computed
  // once and handed out per template so each insight row can show the chart
  // that actually backs its own text, right next to it.
  const chartData = useMemo(() => {
    if (!fullAnalysis) return null;
    const veg = fullAnalysis.vegFormDistribution || [];
    const cover = fullAnalysis.coverTypeDistribution || [];
    const species = fullAnalysis.speciesDistribution || [];
    const speciesChartData = (fullAnalysis.speciesOtherPercentage > 0)
      ? [...species, { species: 'שאר המינים', percentage: fullAnalysis.speciesOtherPercentage, isOther: true }]
      : species;
    const speciesDetail = fullAnalysis.speciesDetail || {};
    const vegFormRaw = fullAnalysis.vegFormRaw || [];
    const layers = fullAnalysis.primary_ForestLayer || [];
    const layerCover = fullAnalysis.primary_LayerCover || [];
    const ageGroupVegForm = fullAnalysis.ageGroupVegForm || { data: [], keys: [] };
    const density = fullAnalysis.densityDistribution || [];
    const composition = fullAnalysis.compositionDistribution || [];
    const h = fullAnalysis.healthMetrics;

    const primaryMap = {};
    (fullAnalysis.primary_VegForm || []).forEach(p => { primaryMap[normalizeVegForm(p.vegForm)] = p.percentage; });
    const compareData = (fullAnalysis.ForestVegForm || []).slice(0, 6).map(f => ({
      name: f.vegForm, 'כלל היער': f.percentage, 'שכבה ראשית': primaryMap[normalizeVegForm(f.vegForm)] ?? 0
    }));

    const healthData = h ? [
      { name: 'התנוונות', value: h.degPct },
      { name: 'עצים פגועים', value: h.harmPct }
    ] : [];

    return { veg, cover, species, speciesChartData, speciesDetail, vegFormRaw, layers, layerCover, ageGroupVegForm, density, composition, h, healthData, compareData };
  }, [fullAnalysis]);

  const NoChartData = () => <p className="text-sm text-gray-400 flex items-center justify-center h-full py-8">אין נתונים גרפיים זמינים</p>;

  // One small chart renderer per template id — this is the "left column" of each insight row.
  const CHART_RENDERERS = {
    veg: (d) => (!d.veg.length && !d.species.length) ? <NoChartData /> : (
      <div className="space-y-4">
        {d.veg.length > 0 && (
          <>
            <p className="text-xs font-semibold text-gray-500">התפלגות הרכב המינים</p>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={d.veg} margin={{ top: 16, bottom: 40 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                <XAxis dataKey="form" tick={{ fontSize: 10, fill: '#374151' }} angle={-20} textAnchor="end" interval={0} axisLine={{ stroke: '#d1d5db' }} />
                <YAxis unit="%" tick={AXIS_TICK} axisLine={{ stroke: '#d1d5db' }} />
                <Tooltip formatter={(v) => `${v}%`} contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="percentage" radius={[6, 6, 0, 0]}>
                  {d.veg.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                  <LabelList dataKey="percentage" position="top" formatter={(v) => `${v}%`} style={{ fontSize: 11, fontWeight: 600, fill: '#374151' }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </>
        )}
        {d.speciesChartData.length > 0 && (
          <>
            <p className="text-xs font-semibold text-gray-500">מיני עצים דומיננטיים (stringCoverType)</p>
            <ResponsiveContainer width="100%" height={190}>
              <BarChart data={d.speciesChartData} layout="vertical" margin={{ left: 10, right: 24 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" />
                <XAxis type="number" unit="%" tick={AXIS_TICK} axisLine={{ stroke: '#d1d5db' }} />
                <YAxis type="category" dataKey="species" width={100} tick={{ fontSize: 10.5, fill: '#374151' }} axisLine={{ stroke: '#d1d5db' }} />
                <Tooltip formatter={(v) => `${v}%`} contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="percentage" radius={[0, 6, 6, 0]}>
                  {d.speciesChartData.map((entry, i) => <Cell key={i} fill={entry.isOther ? '#9ca3af' : SPECIES_BLUES[i % SPECIES_BLUES.length]} />)}
                  <LabelList dataKey="percentage" position="right" formatter={(v) => `${v}%`} style={{ fontSize: 11, fontWeight: 600, fill: '#374151' }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </>
        )}
      </div>
    ),
    vegform: (d) => d.vegFormRaw.length === 0 ? <NoChartData /> : (
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={d.vegFormRaw} margin={{ top: 16, bottom: 40 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
          <XAxis dataKey="form" tick={{ fontSize: 10, fill: '#374151' }} angle={-20} textAnchor="end" interval={0} axisLine={{ stroke: '#d1d5db' }} />
          <YAxis unit="%" tick={AXIS_TICK} axisLine={{ stroke: '#d1d5db' }} />
          <Tooltip formatter={(v) => `${v}%`} contentStyle={TOOLTIP_STYLE} />
          <Bar dataKey="percentage" radius={[6, 6, 0, 0]}>
            {d.vegFormRaw.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
            <LabelList dataKey="percentage" position="top" formatter={(v) => `${v}%`} style={{ fontSize: 11, fontWeight: 600, fill: '#374151' }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    ),
    compare: (d) => d.compareData.length === 0 ? <NoChartData /> : (
      <ResponsiveContainer width="100%" height={230}>
        <BarChart data={d.compareData} margin={{ bottom: 30, top: 16 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#374151' }} angle={-20} textAnchor="end" interval={0} axisLine={{ stroke: '#d1d5db' }} />
          <YAxis unit="%" tick={AXIS_TICK} axisLine={{ stroke: '#d1d5db' }} />
          <Tooltip formatter={(v) => `${v}%`} contentStyle={TOOLTIP_STYLE} />
          <Legend />
          <Bar dataKey="כלל היער" fill={TWO_TONE[0]} radius={[4, 4, 0, 0]}>
            <LabelList dataKey="כלל היער" position="top" formatter={(v) => `${v}%`} style={{ fontSize: 10, fontWeight: 600, fill: TWO_TONE[0] }} />
          </Bar>
          <Bar dataKey="שכבה ראשית" fill={TWO_TONE[1]} radius={[4, 4, 0, 0]}>
            <LabelList dataKey="שכבה ראשית" position="top" formatter={(v) => `${v}%`} style={{ fontSize: 10, fontWeight: 600, fill: TWO_TONE[1] }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    ),
    layer: (d) => d.layers.length === 0 ? <NoChartData /> : (
      <ResponsiveContainer width="100%" height={230}>
        <BarChart data={d.layers} margin={{ top: 16 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
          <XAxis dataKey="layer" tick={{ fontSize: 11, fill: '#374151' }} axisLine={{ stroke: '#d1d5db' }} />
          <YAxis unit="%" tick={AXIS_TICK} axisLine={{ stroke: '#d1d5db' }} />
          <Tooltip formatter={(v) => `${v}%`} contentStyle={TOOLTIP_STYLE} />
          <Bar dataKey="percentage" radius={[6, 6, 0, 0]}>
            {d.layers.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
            <LabelList dataKey="percentage" position="top" formatter={(v) => `${v}%`} style={{ fontSize: 11, fontWeight: 600, fill: '#374151' }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    ),
    layerCover: (d) => d.layerCover.length === 0 ? <NoChartData /> : (
      <ResponsiveContainer width="100%" height={230}>
        <BarChart data={d.layerCover} margin={{ top: 16 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
          <XAxis dataKey="cover" tick={{ fontSize: 11, fill: '#374151' }} axisLine={{ stroke: '#d1d5db' }} />
          <YAxis unit="%" tick={AXIS_TICK} axisLine={{ stroke: '#d1d5db' }} />
          <Tooltip formatter={(v) => `${v}%`} contentStyle={TOOLTIP_STYLE} />
          <Bar dataKey="percentage" radius={[6, 6, 0, 0]}>
            {d.layerCover.map((_, i) => <Cell key={i} fill={SPECIES_BLUES[i % SPECIES_BLUES.length]} />)}
            <LabelList dataKey="percentage" position="top" formatter={(v) => `${v}%`} style={{ fontSize: 11, fontWeight: 600, fill: '#374151' }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    ),
    ageVeg: (d) => d.ageGroupVegForm.data.length === 0 ? <NoChartData /> : (
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={d.ageGroupVegForm.data} margin={{ top: 16 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
          <XAxis dataKey="ageGroup" tick={{ fontSize: 11, fill: '#374151' }} axisLine={{ stroke: '#d1d5db' }} />
          <YAxis unit="%" tick={AXIS_TICK} axisLine={{ stroke: '#d1d5db' }} />
          <Tooltip formatter={(v) => `${v}%`} contentStyle={TOOLTIP_STYLE} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          {d.ageGroupVegForm.keys.map((k, i) => (
            <Bar key={k} dataKey={k} stackId="a" fill={k === 'אחר' ? '#9ca3af' : PALETTE[i % PALETTE.length]}
              radius={i === d.ageGroupVegForm.keys.length - 1 ? [6, 6, 0, 0] : [0, 0, 0, 0]} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    ),
    density: (d) => d.density.length === 0 ? <NoChartData /> : (
      <ResponsiveContainer width="100%" height={190}>
        <BarChart data={d.density} margin={{ top: 14 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
          <XAxis dataKey="density" tick={{ fontSize: 10.5, fill: '#374151' }} axisLine={{ stroke: '#d1d5db' }} />
          <YAxis unit="%" tick={AXIS_TICK} axisLine={{ stroke: '#d1d5db' }} />
          <Tooltip formatter={(v) => `${v}%`} contentStyle={TOOLTIP_STYLE} />
          <Bar dataKey="percentage" fill="#0ea5e9" radius={[6, 6, 0, 0]}>
            <LabelList dataKey="percentage" position="top" formatter={(v) => `${v}%`} style={{ fontSize: 10, fontWeight: 600, fill: '#0369a1' }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    ),
    structure: (d) => d.composition.length === 0 ? <NoChartData /> : (
      <ResponsiveContainer width="100%" height={190}>
        <BarChart data={d.composition} margin={{ top: 14 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
          <XAxis dataKey="composition" tick={{ fontSize: 10.5, fill: '#374151' }} axisLine={{ stroke: '#d1d5db' }} />
          <YAxis unit="%" tick={AXIS_TICK} axisLine={{ stroke: '#d1d5db' }} />
          <Tooltip formatter={(v) => `${v}%`} contentStyle={TOOLTIP_STYLE} />
          <Bar dataKey="percentage" fill="#7c3aed" radius={[6, 6, 0, 0]}>
            <LabelList dataKey="percentage" position="top" formatter={(v) => `${v}%`} style={{ fontSize: 10, fontWeight: 600, fill: '#6d28d9' }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    ),
    health: (d) => !d.h ? <NoChartData /> : (
      <div>
        <ResponsiveContainer width="100%" height={210}>
          <BarChart data={d.healthData} margin={{ top: 16 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
            <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#374151' }} axisLine={{ stroke: '#d1d5db' }} />
            <YAxis unit="%" tick={AXIS_TICK} axisLine={{ stroke: '#d1d5db' }} />
            <Tooltip formatter={(v) => `${v}%`} contentStyle={TOOLTIP_STYLE} />
            <Bar dataKey="value" radius={[6, 6, 0, 0]}>
              <Cell fill="#d97706" />
              <Cell fill="#dc2626" />
              <LabelList dataKey="value" position="top" formatter={(v) => `${v}%`} style={{ fontSize: 11, fontWeight: 600, fill: '#374151' }} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        {d.h.invasiveFociCount > 0 && (
          <p className="text-xs text-gray-500 mt-2">מינים פולשים דווחו ב-{d.h.invasiveFociCount} עומדים</p>
        )}
      </div>
    ),
  };

  const FileInfoCard = () => jsonData && (
    <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
      <div className={`mb-4 border rounded-lg px-4 py-3 flex items-center justify-between gap-2 ${forestName ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'}`}>
        <div className="flex items-center gap-2">
          <span className="text-lg">{forestName ? '🌲' : '❓'}</span>
          <span className={`font-bold text-lg ${forestName ? 'text-green-900' : 'text-gray-400'}`}>{forestName || 'שם יער לא נמצא'}</span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div className="bg-gray-50 p-3 rounded"><p className="text-gray-600">מספר עומדים</p><p className="text-2xl font-bold text-green-600">{jsonData.features?.length || 0}</p></div>
        <div className="bg-gray-50 p-3 rounded"><p className="text-gray-600">סך שטח (דונם)</p><p className="text-2xl font-bold text-green-600">{(jsonData.features?.reduce((s, f) => s + (f.attributes?.Dunam || 0), 0) || 0).toLocaleString('he-IL', { maximumFractionDigits: 0 })}</p></div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 p-6" dir="rtl">
      <div className="max-w-4xl mx-auto">

        {/* Header */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="flex items-center gap-3 mb-2">
            <TrendingUp className="w-8 h-8 text-green-600" />
            <h1 className="text-3xl font-bold text-gray-800">סוכן תובנות יערניות</h1>
          </div>
          <div className="flex items-center gap-3 mb-1">
            <span className="bg-green-100 text-green-800 text-xs font-bold px-2 py-1 rounded-full">v2.5</span>
            <span className="text-xs text-gray-400">עודכן לאחרונה: 24.12.2026</span>
          </div>
          <p className="text-gray-600">בחר יער וקבל תובנות מנוסחות, או שאל שאלה חופשית</p>
        </div>

        {/* Screen 1: forest picker */}
        {!showInsights && <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold flex items-center gap-2"><Trees className="w-5 h-5" />שלב 1: בחירת יער</h2>
            <button onClick={refreshForests} disabled={forestsLoading} title="רענן רשימה"
              className="text-gray-400 hover:text-green-600 transition disabled:opacity-50">
              <RefreshCw className={`w-4 h-4 ${forestsLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {forests.length > 6 && (
            <div className="relative mb-3">
              <Search className="w-4 h-4 text-gray-400 absolute top-1/2 -translate-y-1/2 start-3" />
              <input type="search" value={search} onChange={e => setSearch(e.target.value)}
                placeholder="חיפוש יער..." aria-label="חיפוש יער"
                className="w-full ps-9 pe-3 py-2 border-2 border-gray-200 rounded-lg focus:border-green-500 focus:outline-none transition" />
            </div>
          )}

          {forests.length > 0 && (
            <div role="group" aria-label="סינון לפי מרחב" className="flex flex-wrap gap-2 mb-3">
              {[{ id: '', name: 'הכל' }, ...DISTRICTS].map(d => {
                const colors = DISTRICT_COLORS[d.id] || NO_DISTRICT_COLORS;
                const active = district === d.id;
                return (
                  <button key={d.id} onClick={() => setDistrict(d.id)} aria-pressed={active}
                    className={`flex items-center gap-1.5 text-sm font-semibold rounded-full border-2 px-3 py-1 transition ${active ? colors.active : 'bg-white border-gray-200 text-gray-700 hover:border-gray-400'}`}>
                    {d.id && <Trees className={`w-4 h-4 ${active ? '' : colors.icon}`} />}
                    {d.name} ({forests.filter(f => !d.id || f.district === d.id).length})
                  </button>
                );
              })}
            </div>
          )}

          {forestLoading && (
            <ProgressBar value={forestProgress}
              label={`טוען את ${forests.find(f => hashForPath(f.path) === `#${openForest}`)?.label || forestNameFromFile(decodeForestName(openForest)) || 'היער'}`} />
          )}
          {!forestLoading && forestsLoading && forests.length === 0 && <ProgressBar value={listProgress} label="טוען רשימת יערות" />}
          {!forestsLoading && forests.length === 0 && !forestsError && (
            <p className="text-sm text-gray-500">אין עדיין יערות. הוסף קובצי JSON לתיקייה forest_insights_app/json ב-GitHub, והם יופיעו כאן כעבור כדקה.</p>
          )}
          {forests.length > 0 && visibleForests.length === 0 && <p className="text-sm text-gray-500">{district ? 'לא נמצא יער מתאים במרחב שנבחר.' : 'לא נמצא יער בשם הזה.'}</p>}

          {forestsError && <p className="text-sm text-red-600 mb-3">⚠ {forestsError}</p>}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            {visibleForests.map(item => (
              <button key={item.path} onClick={() => { window.location.hash = hashForPath(item.path); }} disabled={forestLoading}
                className={`flex items-center gap-2 text-right text-sm font-medium rounded-lg px-3 py-2 border-2 text-gray-700 disabled:opacity-50 transition ${(DISTRICT_COLORS[item.district] || NO_DISTRICT_COLORS).tile}`}>
                <Trees className={`w-4 h-4 shrink-0 ${(DISTRICT_COLORS[item.district] || NO_DISTRICT_COLORS).icon}`} />
                <span className="min-w-0 break-words">{item.label}</span>
              </button>
            ))}
          </div>
        </div>}

        {/* Screen 2: the chosen forest */}
        {showInsights && (
          <>
            <button onClick={() => { window.location.hash = ''; }}
              className="mb-4 flex items-center gap-2 bg-white text-green-700 hover:text-green-900 font-semibold rounded-lg shadow px-4 py-2 transition">
              <ArrowRight className="w-4 h-4" />בחירת יער אחר
            </button>
            <FileInfoCard />
            <ForestWarnings warnings={jsonData.warnings} />

            {/* Merged step 2+3: insights with their charts, main view */}
            <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
              <div className="flex items-center justify-between mb-1">
                <h2 className="text-xl font-semibold flex items-center gap-2"><BarChart3 className="w-5 h-5" />שלב 2: תובנות מרכזיות</h2>
                <button onClick={() => setView(view === 'report' ? 'advanced' : 'report')}
                  className="text-xs font-semibold text-green-700 hover:text-green-900 border border-green-200 rounded-full px-3 py-1 transition">
                  {view === 'report' ? 'שאלה חופשית (מתקדם)' : '← חזרה לתובנות'}
                </button>
              </div>

              {view === 'report' && (
                <>
                  <p className="text-gray-500 text-sm mb-4">כל תובנה מוצגת לצד הגרף שמבסס אותה, לבחינה חזותית מהירה</p>
                  <div className="space-y-4">
                    {reportResults.map((r, i) => (
                      <div key={i} className={`rounded-xl border-2 overflow-hidden ${r.error ? 'border-red-200' : 'border-green-200'}`}>
                        <div className={`px-4 py-2 flex items-center justify-between ${r.error ? 'bg-red-50' : 'bg-green-50'}`}>
                          <span className="font-semibold text-sm text-gray-700">{r.name}</span>
                          {r.text && (
                            <button onClick={() => copyText(r.secondaryText ? `${r.text} ${r.secondaryText}` : r.text, i)}
                              className="flex items-center gap-1 text-xs text-green-700 hover:text-green-900 transition">
                              {copiedIdx === i ? <><Check className="w-3.5 h-3.5" />הועתק</> : <><Copy className="w-3.5 h-3.5" />העתק</>}
                            </button>
                          )}
                        </div>
                        {r.error ? (
                          <div className="p-4 flex items-center gap-2 text-red-600 text-sm"><AlertTriangle className="w-4 h-4" />{r.error}</div>
                        ) : r.secondaryText ? (
                          <div className="p-4 space-y-4">
                            <p className="text-gray-800 leading-relaxed">{r.text}</p>
                            <div className="bg-gray-50 rounded-lg p-3">
                              {chartData && CHART_RENDERERS[r.id] ? CHART_RENDERERS[r.id](chartData) : <NoChartData />}
                            </div>
                            <p className="text-gray-800 leading-relaxed">{r.secondaryText}</p>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4">
                            <div>
                              <p className="text-gray-800 leading-relaxed">{r.text}</p>
                              {r.note && <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-2 py-1 mt-2 inline-block">⚠ {r.note}</p>}
                            </div>
                            <div className="bg-gray-50 rounded-lg p-3">
                              {chartData && CHART_RENDERERS[r.id] ? CHART_RENDERERS[r.id](chartData) : <NoChartData />}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}

              {view === 'advanced' && (
                <div className="pt-2">
                  <p className="text-gray-500 text-sm mb-4">מצב צדדי לשאלה חופשית שלא נענית באחת מהתבניות הקבועות</p>
                  <ModelSettings />
                  <textarea
                    className="w-full p-4 border-2 border-gray-200 rounded-lg focus:border-green-500 focus:outline-none transition text-right resize-none"
                    rows="4" placeholder="כתוב שאלה או בחר תבנית מוכנה מטה..."
                    value={prompt} onChange={e => setPrompt(e.target.value)}
                  />
                  <div className="mt-4">
                    <p className="text-sm font-semibold text-gray-700 mb-2">תבניות מוכנות:</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {templates.map((t, i) => (
                        <button key={i} onClick={() => setPrompt(t.rules)}
                          className="text-right bg-gradient-to-br from-green-50 to-emerald-50 hover:from-green-100 hover:to-emerald-100 border-2 border-green-200 p-3 rounded-lg transition">
                          <div className="font-semibold text-green-800">{t.name}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                  <button onClick={analyzeData} disabled={loading || !prompt}
                    className="mt-4 w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-semibold py-3 px-6 rounded-lg transition flex items-center justify-center gap-2">
                    {loading ? <><div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>מנתח...</> : <><Sparkles className="w-5 h-5" />צור תובנה</>}
                  </button>
                  {insight && (
                    <div className="mt-6 bg-gradient-to-br from-green-600 to-emerald-700 rounded-xl p-6 text-white">
                      <h3 className="text-lg font-semibold mb-3 flex items-center gap-2"><TrendingUp className="w-5 h-5" />תובנה</h3>
                      <div className="bg-white/10 rounded-lg p-4"><p className="text-lg leading-relaxed">{insight}</p></div>
                      {insightNote && <p className="text-xs text-amber-100 bg-black/15 rounded-md px-3 py-2 mt-3">⚠ {insightNote}</p>}
                    </div>
                  )}
                  {error && <div className="mt-4 bg-red-50 border-2 border-red-200 rounded-xl p-4 text-red-700"><p className="font-medium">⚠️ {error}</p></div>}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

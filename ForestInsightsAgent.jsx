import { useState, useMemo, useEffect } from "react";
import { Upload, Sparkles, FileJson, TrendingUp, Copy, Check, AlertTriangle, BarChart3, Library, Trash2, RefreshCw, Save } from "lucide-react";
import { Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, LabelList, ResponsiveContainer } from "recharts";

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

const FOREST_NAMES = {
  4240:"אופקים",4201:"אורים",4371:"אילת",4105:"איתן",4106:"אמציה",4110:"ארז",3101:"אשדוד",4255:"אשל הנשיא",4301:"אשלים",3110:"באר טוביה",4335:"באר שבע",4273:"בארי",4233:"בית קמה",4203:"גבולות",4115:"גברעם",3205:"גוברין",4204:"גילת",4102:"דבירה",4129:"דודאים",4183:"דורות",4302:"דימונה",4321:"המכתש הגדול",4361:"המכתש הקטן",4185:"חולות אשקלון",4206:"חולות חלוצה",4327:"חולות עגור",4350:"חירן",4103:"חלץ",4139:"חסה",4369:"חצבה",4334:"חצרון",4212:"חצרים",4216:"חשיף",4121:"יד מרדכי",4370:"יטבתה",4322:"ירוחם",4306:"יתיר",4304:"יתיר צפון",4124:"כוכב",4213:"כיסופים",4315:"כסייפה",4123:"כרמון",4174:"כרמים",4128:"להב",4120:"לכיש",4119:"מאחז",4228:"מגן",4194:"מורן",4363:"מישור פארן",4307:"מיתר",4217:"מעון",4113:"מערב הר חברון",3202:"מראשה",4309:"משאבי שדה",4332:"משוש",4220:"משמר הנגב",4323:"נבטים",4209:"נחל אסף",4221:"נחל הבשור",4232:"נחל חנון",4211:"נחל עשן",4333:"ניצנה",4235:"נתיבות",4215:"סיירת שקד",4329:"עבדת",4338:"עומר",4314:"ערד",4324:"ערוער",4298:"פארק באר שבע",4143:"פלוגות",4205:"פתחת שלום",4272:"צוחר",4118:"קדמה",4114:"קוממיות",4116:"קרית גת",4316:"רביבים",4266:"רהט",4117:"רוחמה",4308:"רמון",4319:"רמת בקע",4325:"רמת חובב",4328:"רמת מטרד",4210:"רנן",4330:"שבטה",4150:"שדרות",4202:"שובל",4231:"שובלים",4208:"שוקדה",4154:"שחריה",4234:"תלמי בילו",4109:"תלמים",4365:"תמנע",
  3403:"אום אל פחם",3103:"איילון",3147:"אילנות",3412:"אלונה",3401:"אליקים",3302:"אשתאול",3102:"בילו",3213:"ביתר",3105:"בן שמן",3189:"בנימין",3203:"בר גיורא",3106:"ברקת",3408:"גבעת עוז",3115:"גדרות",3133:"גזר",3402:"גלעד",3411:"דליה",3410:"הזורע",3311:"החמישה",3129:"הכח",3221:"הלה",3445:"הנדיב",3330:"הצופים",3303:"הקדושים",3301:"הראל",3111:"השרון",3409:"חדרה",3134:"חולדה",3119:"חורשים",3405:"חורשן",3414:"חן",3415:"חפר",3254:"חרובית",3350:"ירושלים",3232:"ישעי",3312:"כפירה",3416:"מגידו",3406:"מגל",3116:"מודיעין",3229:"מטע",3404:"מי עמי",3413:"מנשה",3417:"מצר",3224:"משואה",3421:"משמר העמק",3310:"נווה אילן",3218:"נחושה",3113:"נחשון",3108:"נען",3139:"נתניה",3320:"סטף",3201:"עדולם",3429:"עין השופט",3418:"עירון",3321:"עמינדב",3208:"עציון",3142:"פארק איילון",3109:"פולג",3407:"פרדס חנה",3146:"צור נתן",3216:"צלפון",3209:"צפית",3233:"צרעה",3194:"קסם",3135:"רובין",3489:"שומרון דרום",3207:"שורק",
  1324:"אביב",1204:"אודם",1262:"אורטל",1303:"אחיהוד",1304:"אילון",1259:"אלוני הבשן",1107:"אלונים",1307:"אלקוש",1208:"אמנון",1203:"ביריה",1116:"בית אורן",1318:"בית העמק",1441:"בית השיטה",1219:"בית ציידה",1482:"בית קשת",1412:"בית שאן",1104:"בלפור",1280:"בני יהודה",1404:"בקעת ארבל",1407:"בקעת יבניאל",1293:"בראון",1236:"ברעם",1449:"גבעת המורה",1205:"גדות גונן",1305:"גורן",1326:"גילון",1476:"גלבוע",1432:"גני חוגה",1215:"דלתון",1237:"החולה",1115:"היערנים",1365:"המפרץ",1355:"הר אחים",1210:"הר מירון",1322:"הר עצמון",1483:"הר תבור",1239:"הרי נפתלי",1110:"חוף הכרמל",1207:"חזון",1105:"חיפה",1306:"חניתה",1279:"חרוב",1291:"חרמונית",1417:"טבריה",1402:"טורען",1349:"יובלים",1311:"יחיעם",1313:"כברי",1272:"כמון",1102:"כפר החורש",1463:"כפר קיש",1223:"כרמיאל",1405:"לביא",1281:"לוטם",1268:"מבוא חמה",1202:"מורדות גולן",1481:"מורדות נצרת",1413:"מחולה",1229:"מחנה ירדן",1201:"מטולה",1211:"מירון",1255:"מלכיה",1406:"מנחמיה",1468:"מסד",1423:"מעוז חיים",1247:"מעלה גמלא",1333:"מעלות",1265:"מרום גולן",1250:"נבי יושע",1301:"נהריה",1117:"נחל חיק",1213:"נחל לימונים",1227:"נחל מיצר",1113:"נחל תות",1308:"נטועה",1111:"ניר עציון",1282:"נמרוד",1214:"סאסא",1435:"עין גב",1450:"עין דור",1414:"עין הנציב",1302:"עכו",1217:"עמיעד",1403:"עמק הירדן",1101:"עמק יזרעאל",1270:"פארק הירדן",1410:"פוריה",1232:"פלגי מים",1254:"פקיעין",1309:"צונם",1103:"ציפורי",1266:"ציר המפלים",1209:"קדרים",1228:"קידמת צבי",1225:"קלע",1278:"קצרין",1364:"קריית אתא",1114:"קרן כרמל",1264:"קשת",1319:"ראש הנקרה",1112:"רכס החוף",1411:"רכס יבנאל",1221:"רכס כורזים",1408:"רכס ליבנים",1267:"רמות",1418:"רמות יששכר",1295:"רמת מגשימים",1218:"רמת רזים",1320:"שגב",1235:"שדה אליעזר",1321:"שומרה",1206:"שיפון",1323:"שכניה",1263:"שעל",1220:"שפר",1363:"שפרעם",1401:"תענך",1341:"תפן"
};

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

// `host` is passed only by the GitHub Pages build (forest_insights_app/source/main.jsx).
// Inside Claude there is no host, and the app behaves as the original artifact did.
//   host.askModel(promptText)  answers a free-text question
//   host.ModelSettings         component for entering the user's own API key
//   host.maxLibraryFileMB      file size limit of the per-browser library
export default function ForestInsightsAgent({ host } = {}) {
  const [view, setView] = useState('report'); // 'report' (default/main) or 'advanced' (free-text side tab)
  const [jsonData, setJsonData] = useState(null);
  const [fileName, setFileName] = useState('');
  const [forestName, setForestName] = useState('');
  const [fullAnalysis, setFullAnalysis] = useState(null);
  const [prompt, setPrompt] = useState('');
  const [insight, setInsight] = useState('');
  const [insightNote, setInsightNote] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedIdx, setCopiedIdx] = useState(null);

  // Shared file library (window.storage) — visible to everyone who opens this artifact.
  const [libraryFiles, setLibraryFiles] = useState([]);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [libraryError, setLibraryError] = useState('');
  const [loadingKey, setLoadingKey] = useState(null);
  const [savingToLibrary, setSavingToLibrary] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [deleteConfirmKey, setDeleteConfirmKey] = useState(null);
  const [bulkUploading, setBulkUploading] = useState(false);
  const [bulkResults, setBulkResults] = useState([]);

  const LIB_PREFIX = 'file:';
  const maxLibraryFileMB = host?.maxLibraryFileMB ?? 4.5;
  const MAX_LIBRARY_FILE_BYTES = maxLibraryFileMB * 1024 * 1024;
  const libraryLabel = host ? 'הספרייה בדפדפן זה' : 'הספרייה המשותפת';
  const inLibraryLabel = host ? 'בספרייה בדפדפן זה' : 'בספרייה המשותפת';
  const toLibraryLabel = host ? 'לספרייה בדפדפן זה' : 'לספרייה המשותפת';
  const sanitizeKey = (s) => (s || 'יער')
    .replace(/\.json$/i, '')
    .replace(/['"\\/]/g, '')
    .replace(/\s+/g, '_')
    .slice(0, 150) || 'יער';
  const keyToDisplayName = (key) => key.slice(LIB_PREFIX.length).replace(/_/g, ' ');

  const refreshLibrary = async () => {
    setLibraryLoading(true);
    setLibraryError('');
    try {
      const res = await window.storage.list(LIB_PREFIX, true);
      const keys = res?.keys || [];
      setLibraryFiles(keys.map(k => ({ key: k, displayName: keyToDisplayName(k) })).sort((a, b) => a.displayName.localeCompare(b.displayName, 'he')));
    } catch (err) {
      setLibraryError('שגיאה בטעינת רשימת הקבצים השמורים.');
    } finally {
      setLibraryLoading(false);
    }
  };

  useEffect(() => { refreshLibrary(); }, []);

  // Shared by single-file apply, bulk library upload, and anywhere else that
  // needs a forest's display name from raw feature data: FOR_NAM first, then
  // FOR_NO looked up against FOREST_NAMES.
  const extractForestName = (data) => {
    const features = data.features || [];
    for (let i = 0; i < features.length; i++) {
      const val = features[i]?.attributes?.FOR_NAM;
      if (val !== null && val !== undefined && val !== '') return val;
    }
    for (let i = 0; i < features.length; i++) {
      const no = features[i]?.attributes?.FOR_NO;
      if (no !== null && no !== undefined && no !== '') return FOREST_NAMES[parseInt(no)] || '';
    }
    return '';
  };

  // Shared by both "upload a file" and "load from the shared library" — parses
  // once, then runs the same forest-name lookup and full analysis either way.
  const applyJsonData = (data, displayName) => {
    setFileName(displayName);
    setError('');
    setForestName('');
    setFullAnalysis(null);
    setInsight('');
    setInsightNote(null);
    setSavedNotice('');
    setJsonData(data);
    const features = data.features || [];
    const name = extractForestName(data);
    setForestName(name);
    const allFieldsTrigger = 'covertype הרכב מינים תצורת צומח forestvegform primary_vegform שכבה ראשית השוואה primary_forestlayer קומת גובה primary_layercover actualagegroup density צפיפות מבנה health בריאות התנוונות פולשים';
    setFullAnalysis(analyzeLocally(features, allFieldsTrigger));
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        applyJsonData(data, file.name);
      } catch {
        setError('שגיאה בקריאת הקובץ. אנא ודא שזה קובץ JSON תקין.');
        setJsonData(null);
      }
    };
    reader.readAsText(file);
  };

  const loadFromLibrary = async (item) => {
    setLoadingKey(item.key);
    setLibraryError('');
    try {
      const res = await window.storage.get(item.key, true);
      const data = JSON.parse(res.value);
      applyJsonData(data, item.displayName + '.json');
    } catch (err) {
      setLibraryError(`שגיאה בטעינת "${item.displayName}" מהספרייה.`);
    } finally {
      setLoadingKey(null);
    }
  };

  const saveToLibrary = async () => {
    if (!jsonData) return;
    setSavingToLibrary(true);
    setLibraryError('');
    setSavedNotice('');
    try {
      const serialized = JSON.stringify(jsonData);
      if (serialized.length > MAX_LIBRARY_FILE_BYTES) {
        setLibraryError(`הקובץ גדול מדי לשמירה בספרייה (מעל כ-${maxLibraryFileMB}MB).`);
        return;
      }
      const baseName = forestName || fileName.replace(/\.json$/i, '') || 'יער';
      const key = LIB_PREFIX + sanitizeKey(baseName);
      const result = await window.storage.set(key, serialized, true);
      if (!result) throw new Error('empty result');
      setSavedNotice(`נשמר ${inLibraryLabel} כ"${keyToDisplayName(key)}"`);
      refreshLibrary();
    } catch (err) {
      setLibraryError(`שגיאה בשמירה ${toLibraryLabel}.`);
    } finally {
      setSavingToLibrary(false);
    }
  };

  const readFileAsText = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => resolve(ev.target.result);
    reader.onerror = () => reject(new Error('read failed'));
    reader.readAsText(file);
  });

  // Bulk variant of saveToLibrary: takes several files straight from an
  // <input multiple>, independent of whatever is currently loaded in the
  // main "upload → analyze" flow (jsonData/fileName/forestName are untouched).
  // Each file is read, parsed and saved to window.storage in turn — sequential
  // rather than Promise.all, so storage calls aren't fired in a burst, and so
  // results can be shown to the user as they land rather than all at once.
  const handleBulkUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = ''; // allow re-selecting the same file(s) again later
    if (!files.length) return;
    setBulkUploading(true);
    setBulkResults(files.map(f => ({ name: f.name, status: 'pending' })));
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      let entry;
      try {
        const text = await readFileAsText(file);
        const data = JSON.parse(text);
        const serialized = JSON.stringify(data);
        if (serialized.length > MAX_LIBRARY_FILE_BYTES) {
          entry = { name: file.name, status: 'error', message: `גדול מדי (מעל כ-${maxLibraryFileMB}MB)` };
        } else {
          const baseName = extractForestName(data) || file.name.replace(/\.json$/i, '') || 'יער';
          const key = LIB_PREFIX + sanitizeKey(baseName);
          const result = await window.storage.set(key, serialized, true);
          if (!result) throw new Error('empty result');
          entry = { name: file.name, status: 'success', savedAs: keyToDisplayName(key) };
        }
      } catch (err) {
        entry = { name: file.name, status: 'error', message: 'קובץ JSON לא תקין או שגיאת שמירה' };
      }
      setBulkResults(prev => prev.map((r, idx) => idx === i ? entry : r));
    }
    setBulkUploading(false);
    refreshLibrary();
  };

  const deleteFromLibrary = async (item) => {
    setLibraryError('');
    try {
      await window.storage.delete(item.key, true);
      setDeleteConfirmKey(null);
      refreshLibrary();
    } catch (err) {
      setLibraryError(`שגיאה במחיקת "${item.displayName}".`);
    }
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

  const callAPI = async (promptText) => {
    if (host?.askModel) return host.askModel(promptText);
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'claude-sonnet-4-20250514', max_tokens: 1000, messages: [{ role: 'user', content: promptText }] })
    });
    if (!res.ok) throw new Error('שגיאת שרת: ' + res.status);
    const data = await res.json();
    return data.content?.[0]?.text || '';
  };

  const analyzeData = async () => {
    if (!jsonData || !prompt) { setError('אנא העלה קובץ JSON וכתוב פרומפט'); return; }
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
        : await callAPI(buildPrompt(analysis, prompt));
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
        <button onClick={saveToLibrary} disabled={savingToLibrary}
          className="flex items-center gap-1.5 text-xs font-semibold text-green-700 hover:text-green-900 border border-green-300 hover:bg-green-100 rounded-full px-3 py-1.5 transition disabled:opacity-50 shrink-0">
          {savingToLibrary
            ? <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-green-700"></div>
            : <Save className="w-3.5 h-3.5" />}
          שמור {toLibraryLabel}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div className="bg-gray-50 p-3 rounded"><p className="text-gray-600">מספר עומדים</p><p className="text-2xl font-bold text-green-600">{jsonData.features?.length || 0}</p></div>
        <div className="bg-gray-50 p-3 rounded"><p className="text-gray-600">סך שטח (דונם)</p><p className="text-2xl font-bold text-green-600">{(jsonData.features?.reduce((s, f) => s + (f.attributes?.Dunam || 0), 0) || 0).toLocaleString('he-IL', { maximumFractionDigits: 0 })}</p></div>
      </div>
      {savedNotice && <p className="text-xs text-green-700 mt-3">✓ {savedNotice}</p>}
      {libraryError && <p className="text-xs text-red-600 mt-3">⚠ {libraryError}</p>}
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
            <span className="bg-green-100 text-green-800 text-xs font-bold px-2 py-1 rounded-full">v2.2</span>
            <span className="text-xs text-gray-400">עודכן לאחרונה: 15.09.2026</span>
          </div>
          <p className="text-gray-600">העלה קובץ JSON, שאל שאלה, וקבל תובנה מנוסחת</p>
        </div>

        {/* File Upload */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2"><Upload className="w-5 h-5" />שלב 1: העלאת קובץ</h2>
          <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-green-300 border-dashed rounded-lg cursor-pointer bg-green-50 hover:bg-green-100 transition">
            <FileJson className="w-10 h-10 mb-2 text-green-500" />
            <p className="text-sm text-gray-700"><span className="font-semibold">לחץ להעלאת קובץ JSON</span></p>
            {fileName && <p className="text-xs text-green-600 font-medium mt-1">✓ {fileName}</p>}
            <input type="file" className="hidden" accept=".json" onChange={handleFileUpload} />
          </label>

          {/* Shared file library */}
          <div className="mt-5 pt-5 border-t border-gray-100">
            <div className="flex items-center justify-between mb-3 gap-3 flex-wrap">
              <p className="text-sm font-semibold text-gray-700 flex items-center gap-2"><Library className="w-4 h-4" />או בחר מתוך {libraryLabel}</p>
              <div className="flex items-center gap-3">
                <label className={`flex items-center gap-1.5 text-xs font-semibold text-green-700 hover:text-green-900 border border-green-300 hover:bg-green-100 rounded-full px-3 py-1.5 transition cursor-pointer ${bulkUploading ? 'opacity-50 pointer-events-none' : ''}`}>
                  {bulkUploading
                    ? <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-green-700"></div>
                    : <Upload className="w-3.5 h-3.5" />}
                  טען קבצי JSON לספרייה
                  <input type="file" multiple accept=".json" className="hidden" onChange={handleBulkUpload} disabled={bulkUploading} />
                </label>
                <button onClick={refreshLibrary} disabled={libraryLoading} title="רענן"
                  className="text-gray-400 hover:text-green-600 transition disabled:opacity-50">
                  <RefreshCw className={`w-4 h-4 ${libraryLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {bulkResults.length > 0 && (
              <div className="mb-4 bg-gray-50 border border-gray-200 rounded-lg p-3">
                <p className="text-xs font-semibold text-gray-600 mb-1.5">
                  העלאה מרובה: {bulkResults.filter(r => r.status === 'success').length}/{bulkResults.length} נשמרו בהצלחה
                  {bulkUploading && <span className="text-gray-400"> (מעלה...)</span>}
                </p>
                <div className="space-y-1 max-h-40 overflow-y-auto">
                  {bulkResults.map((r, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs">
                      {r.status === 'pending' && <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-gray-400 shrink-0"></div>}
                      {r.status === 'success' && <Check className="w-3.5 h-3.5 text-green-600 shrink-0" />}
                      {r.status === 'error' && <AlertTriangle className="w-3.5 h-3.5 text-red-500 shrink-0" />}
                      <span className="text-gray-700 truncate">{r.name}</span>
                      {r.status === 'success' && <span className="text-gray-400 truncate">← {r.savedAs}</span>}
                      {r.status === 'error' && <span className="text-red-500">{r.message}</span>}
                    </div>
                  ))}
                </div>
                {!bulkUploading && (
                  <button onClick={() => setBulkResults([])} className="text-xs text-gray-400 hover:text-gray-600 mt-2">סגור</button>
                )}
              </div>
            )}

            {libraryLoading && libraryFiles.length === 0 && (
              <p className="text-sm text-gray-400">טוען רשימת קבצים...</p>
            )}
            {!libraryLoading && libraryFiles.length === 0 && !libraryError && (
              <p className="text-sm text-gray-400">אין עדיין קבצים {inLibraryLabel}. העלה קובץ ושמור אותו כאן לשימוש חוזר.</p>
            )}
            {libraryFiles.length > 0 && (
              <div className="space-y-1.5 max-h-56 overflow-y-auto">
                {libraryFiles.map(item => (
                  <div key={item.key} className="flex items-center justify-between bg-gray-50 hover:bg-green-50 rounded-lg px-3 py-2 transition">
                    <button onClick={() => loadFromLibrary(item)} disabled={loadingKey === item.key}
                      className="flex items-center gap-2 text-sm text-gray-700 hover:text-green-800 font-medium flex-1 text-right disabled:opacity-50">
                      {loadingKey === item.key
                        ? <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-green-600 shrink-0"></div>
                        : <FileJson className="w-3.5 h-3.5 text-green-500 shrink-0" />}
                      {item.displayName}
                    </button>
                    {deleteConfirmKey === item.key ? (
                      <span className="flex items-center gap-2 text-xs shrink-0">
                        <button onClick={() => deleteFromLibrary(item)} className="text-red-600 font-semibold hover:text-red-800">מחק</button>
                        <button onClick={() => setDeleteConfirmKey(null)} className="text-gray-400 hover:text-gray-600">בטל</button>
                      </span>
                    ) : (
                      <button onClick={() => setDeleteConfirmKey(item.key)} title={`מחק מתוך ${libraryLabel}`}
                        className="text-gray-300 hover:text-red-500 transition shrink-0 ms-2">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
            {libraryError && <p className="text-xs text-red-600 mt-2">⚠ {libraryError}</p>}
            <p className="text-xs text-gray-400 mt-3">{host
              ? 'הקבצים נשמרים רק בדפדפן הזה, במחשב הזה. הם אינם מועלים לשרת, ומשתמשים אחרים באתר אינם רואים אותם.'
              : 'קבצים בספרייה המשותפת גלויים וניתנים למחיקה על ידי כל מי שפותח את הארטיפקט הזה.'}</p>
          </div>
        </div>

        {error && !jsonData && (
          <div className="mb-6 bg-red-50 border-2 border-red-200 rounded-xl p-4 text-red-700">
            <p className="font-medium">⚠️ {error}</p>
          </div>
        )}

        {jsonData && (
          <>
            <FileInfoCard />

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
                  {host?.ModelSettings && <host.ModelSettings />}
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

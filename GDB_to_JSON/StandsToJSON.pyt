# -*- coding: utf-8 -*-
"""
StandsToJSON.pyt - המרת שכבות העומדים מתוך תיקיית OneDrive ל-JSON לאפליקציית התובנות
=====================================================================================
קלט : תיקייה מסונכרנת של OneDrive (או כל תיקייה אחרת) שיש בה קובצי GDB, בכל עומק:
      תיקיות .gdb או קובצי .gdb.zip.
פלט : לכל יער קובץ JSON אחד, בשם שכבת העומדים (למשל stands_1112_fnl.json).

לכל GDB:
  1. מעתיקים (או פורסים מ-ZIP) אותו לתיקייה זמנית. ההעתקה מורידה קבצים שנמצאים רק בענן, ומונעת
     מ-ArcGIS ליצור קובצי נעילה בתוך OneDrive. קובצי המקור נקראים בלבד.
  2. מאתרים את שכבת העומדים לפי שמה: stands_<מספר יער>_fnl, ואם אין כזו -
     stands_<מספר יער>. גם שכבות בתוך Feature Dataset נמצאות.
  3. כותבים רק את השדות שהאפליקציה קוראת, בלי הפוליגונים ובלי שמות עורכים.
  4. בעומד בלי שטח (Dunam) כותבים ל-JSON את שטח הפוליגון. ה-GDB עצמו אינו משתנה.
  5. מתריעים על נתונים שיטעו את האפליקציה: שדות חסרים, שטח שהושלם או חסר,
     ושטח (Dunam) שאינו תואם את הפוליגון.
  6. שומרים את ההתרעות של כל יער בקובץ שלו, תחת warnings, ואת כל ההתרעות
     והשגיאות של ההרצה בקובץ conversion_report.json.
"""
import json
import os
import re
import shutil
import tempfile
import zipfile
import arcpy

LAYER_NAME = re.compile(r"^stands_(\d{4})(_fnl)?$", re.IGNORECASE)

# השדות שהאפליקציה קוראת (forest_insights_app/source/ForestInsightsAgent.jsx).
REQUIRED_FIELDS = ["Dunam", "CoverType"]
INSIGHT_FIELDS = [
    "stringCoverType", "ForestVegForm", "ForestAgeComposition", "ActualAgeGroup",
    "GeneralDensity", "primary_VegForm", "primary_ForestLayer", "primary_LayerCover",
    "VitalForest_desc", "DegenerationIndex", "TreeHarmIndex", "InvasiveSpecies_desc",
    # סוגי הפגיעה בעצים. BrurntTreesPercent מאוית כך בשכבת הסקר.
    "DeadTreesPercent", "InclinedTreesPercent", "BrokenTreesPercent", "BrurntTreesPercent",
]
OPTIONAL_FIELDS = ["EzorName"]
# שם היער נמצא באחד מהשדות האלה, ולא תמיד ב-FOR_NAM.
NAME_FIELDS = ["FOR_NAM", "ForestName"]

# פער בין Dunam לשטח הפוליגון שמעליו מתריעים: גם יחסי וגם בדונם.
AREA_GAP_RATIO = 0.3
AREA_GAP_DUNAM = 3
MAX_IDS_IN_MESSAGE = 10
# שם שאפליקציית התובנות מתעלמת ממנו ברשימת היערות (forest_insights_app/forests.json).
REPORT_NAME = "conversion_report.json"


class ForestError(Exception):
    """בעיה שבגללה אי אפשר לייצא את היער. layer_name ידוע רק אם השכבה נמצאה."""
    layer_name = None


def is_blank(value):
    return value is None or (isinstance(value, str) and not value.strip())


def find_gdbs(root):
    """כל תיקיות ה-gdb. וקובצי ה-gdb.zip. שמתחת ל-root (או root עצמו)."""
    if root.lower().endswith(".gdb"):
        return [root]
    found = []
    for folder, subfolders, files in os.walk(root):
        found += [os.path.join(folder, f) for f in files if f.lower().endswith(".gdb.zip")]
        found += [os.path.join(folder, d) for d in subfolders if d.lower().endswith(".gdb")]
        subfolders[:] = [d for d in subfolders if not d.lower().endswith(".gdb")]
    return sorted(found)


def gdb_label(gdb, root):
    return os.path.basename(gdb) if gdb == root else os.path.relpath(gdb, root)


def short_reason(err):
    """סיבת הכשל בלי נתיבים. copytree מחזיר שגיאה נפרדת לכל קובץ ב-GDB."""
    if isinstance(err, shutil.Error) and err.args and isinstance(err.args[0], list):
        files = err.args[0]
        # הודעת מערכת יכולה להסתיים בנתיב: "Permission denied: 'D:\\...'"
        reason = str(files[0][2]).split(": '")[0]
        return f"{len(files)} קבצים נכשלו: {reason}"
    return getattr(err, "strerror", None) or str(err)


def unzip_gdb(zip_path, temp_dir):
    """פורס ZIP ומחזיר את ה-GDB שבתוכו, גם אם קובצי ה-GDB נמצאים ישירות בשורש ה-ZIP."""
    target = os.path.join(temp_dir, "unzipped")
    with zipfile.ZipFile(zip_path) as archive:
        archive.extractall(target, [n for n in archive.namelist() if not n.lower().endswith(".lock")])
    gdbs = find_gdbs(target)
    if len(gdbs) == 1:
        return gdbs[0]
    if not gdbs and any(f.lower().endswith(".gdbtable") for f in os.listdir(target)):
        return shutil.move(target, os.path.join(temp_dir, "source.gdb"))
    raise ForestError(f"קובץ ה-ZIP צריך להכיל GDB אחד, ונמצאו בו {len(gdbs)}.")


def copy_gdb(gdb, temp_dir):
    try:
        if gdb.lower().endswith(".zip"):
            return unzip_gdb(gdb, temp_dir)
        return shutil.copytree(gdb, os.path.join(temp_dir, "source.gdb"),
                               ignore=shutil.ignore_patterns("*.lock"))
    except (OSError, shutil.Error, zipfile.BadZipFile) as err:
        raise ForestError("לא ניתן לקרוא את הקובץ. ודא ש-OneDrive פועל ושהסנכרון הסתיים. "
                          f"({short_reason(err)})")


def find_stands_layer(gdb):
    """(נתיב, שם, מספר יער) של שכבת העומדים. שכבת fnl קודמת לשכבה בלי fnl."""
    matches = []
    for folder, _, names in arcpy.da.Walk(gdb, datatype="FeatureClass", type="Polygon"):
        for name in names:
            match = LAYER_NAME.match(name)
            if match:
                matches.append((bool(match.group(2)), os.path.join(folder, name), name, int(match.group(1))))
    final = [m for m in matches if m[0]]
    matches = final or matches
    if not matches:
        raise ForestError("לא נמצאה שכבת עומדים בשם stands_<מספר יער>_fnl.")
    if len(matches) > 1:
        raise ForestError("נמצאה יותר משכבת עומדים אחת: " + ", ".join(m[2] for m in matches))
    return matches[0][1:]


def id_list(ids):
    text = ", ".join(str(i) for i in ids[:MAX_IDS_IN_MESSAGE])
    return text + (f" ועוד {len(ids) - MAX_IDS_IN_MESSAGE}" if len(ids) > MAX_IDS_IN_MESSAGE else "")


def make_warning(kind, message, ids=()):
    """התרעה ל-JSON, עם כל מספרי העומדים. בחלון הכלי מוצגים רק הראשונים."""
    warning = {"type": kind, "message": message}
    if ids:
        warning["objectIds"] = list(ids)
    return warning


def warning_text(warning):
    ids = warning.get("objectIds")
    return warning["message"] + (f" OBJECTID: {id_list(ids)}" if ids else "")


def read_stands(layer, forest_no):
    """(תוכן ה-JSON, רשימת אזהרות) של שכבת עומדים אחת."""
    actual = {f.name.lower(): f.name for f in arcpy.ListFields(layer)}
    missing = [f for f in REQUIRED_FIELDS if f.lower() not in actual]
    if missing:
        raise ForestError("חסרים שדות חובה: " + ", ".join(missing))

    warnings = []
    missing = [f for f in INSIGHT_FIELDS if f.lower() not in actual]
    if missing:
        warnings.append(make_warning(
            "missing_fields", "שדות חסרים, והתובנות שלהם יהיו ריקות: " + ", ".join(missing)))

    fields = [f for f in REQUIRED_FIELDS + INSIGHT_FIELDS + OPTIONAL_FIELDS if f.lower() in actual]
    name_fields = [f for f in NAME_FIELDS if f.lower() in actual]
    columns = ["OID@", "SHAPE@"] + [actual[f.lower()] for f in fields + name_fields]

    stands, forest_names, no_area, area_filled, area_gap = [], [], [], [], []
    with arcpy.da.SearchCursor(layer, columns) as cursor:
        for row in cursor:
            oid, shape = row[0], row[1]
            values = dict(zip(fields + name_fields, row[2:]))
            forest_names += [str(values[f]).strip() for f in name_fields if not is_blank(values[f])]

            dunam = values["Dunam"]
            polygon = shape.getArea("GEODESIC", "SQUAREMETERS") / 1000 if shape else 0
            if not dunam and polygon:
                values["Dunam"] = round(polygon, 3)
                area_filled.append(oid)
            elif not dunam:
                no_area.append(oid)
            elif abs(dunam - polygon) > max(AREA_GAP_DUNAM, AREA_GAP_RATIO * polygon):
                area_gap.append(oid)

            stand = {"OBJECTID": oid, "FOR_NO": forest_no}
            stand.update((f, values[f]) for f in fields if not is_blank(values[f]))
            stands.append(stand)

    if not stands:
        raise ForestError("שכבת העומדים ריקה.")
    if area_filled:
        warnings.append(make_warning(
            "area_from_polygon",
            f"ל-{len(area_filled)} עומדים לא היה שטח (Dunam), והוא הושלם לפי הפוליגון.", area_filled))
    if no_area:
        warnings.append(make_warning(
            "no_area", f"{len(no_area)} עומדים בלי שטח (Dunam) ובלי פוליגון, ולכן לא ייספרו.", no_area))
    if area_gap:
        warnings.append(make_warning(
            "area_mismatch", f"ב-{len(area_gap)} עומדים השטח בשדה Dunam אינו תואם את הפוליגון.", area_gap))

    names = sorted(set(forest_names))
    if len(names) > 1:
        warnings.append(make_warning("several_names", "נמצאו כמה שמות יער בשכבה: " + ", ".join(names)))
    # בלי שם, האפליקציה מזהה את היער לפי FOR_NO.
    if names:
        name = max(names, key=forest_names.count)
        stands = [{"FOR_NAM": name, **stand} for stand in stands]
    return {"features": [{"attributes": stand} for stand in stands]}, warnings


def convert_gdb(gdb):
    """(שם השכבה, תוכן ה-JSON, אזהרות) של GDB אחד."""
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as temp_dir:
        layer, layer_name, forest_no = find_stands_layer(copy_gdb(gdb, temp_dir))
        try:
            data, warnings = read_stands(layer, forest_no)
        except ForestError as err:
            err.layer_name = layer_name
            raise
        return layer_name, data, warnings


def write_json(path, data):
    with open(path, "w", encoding="utf-8") as out:
        json.dump(data, out, ensure_ascii=False, separators=(",", ":"))


def export_forests(gdbs, root, out_dir):
    """מייצא את כל ה-GDB, כותב דוח ומחזיר (כמה יוצאו, כמה נכשלו)."""
    results, exported, failed = {}, [], []

    def fail(label, layer_name, message):
        failed.append({"gdb": label, "layer": layer_name, "error": message})

    arcpy.SetProgressor("step", "קורא קובצי GDB...", 0, len(gdbs), 1)
    for gdb in gdbs:
        label = gdb_label(gdb, root)
        arcpy.SetProgressorLabel(f"קורא: {label}")
        try:
            layer_name, data, warnings = convert_gdb(gdb)
            results.setdefault(layer_name.lower(), []).append((label, layer_name, data, warnings))
        except ForestError as err:
            fail(label, err.layer_name, str(err))
            arcpy.AddWarning(f"✗ {label}: {err}")
        except (RuntimeError, OSError) as err:
            # הודעות של ArcGIS כוללות נתיבים ושם משתמש, והדוח עשוי להתפרסם בריפו ציבורי.
            fail(label, None, "שגיאה בקריאת ה-GDB. הפרטים מופיעים בחלון הכלי.")
            arcpy.AddWarning(f"✗ {label}: {err}")
        arcpy.SetProgressorPosition()
    arcpy.ResetProgressor()

    os.makedirs(out_dir, exist_ok=True)
    for key, copies in results.items():
        # אותה שכבה בשני GDB (למשל גיבוי): לא מנחשים מי מהם העדכני.
        if len(copies) > 1:
            message = (f"{copies[0][1]} נמצאת בכמה GDB. סמן רק אחד מהם ברשימה והרץ שוב: "
                       + ", ".join(c[0] for c in copies))
            arcpy.AddWarning(f"✗ {message}")
            for label, layer_name, _, _ in copies:
                fail(label, layer_name, message)
            continue
        label, layer_name, data, warnings = copies[0]
        broken = [f["gdb"] for f in failed if f["layer"] and f["layer"].lower() == key]
        if broken:
            warnings.append(make_warning(
                "other_copy_failed", f"הקובץ נוצר מ-{label}, כי הייצוא של אותו יער נכשל מ-"
                + ", ".join(broken) + ". ודא שזו הגרסה הנכונה."))
        path = os.path.join(out_dir, f"{layer_name}.json")
        write_json(path, {**data, "warnings": warnings})
        exported.append({"gdb": label, "layer": layer_name, "stands": len(data["features"]),
                         "warnings": warnings})
        arcpy.AddMessage(f"✓ {label}: {len(data['features'])} עומדים ← {path}")
        for warning in warnings:
            arcpy.AddWarning(f"   {layer_name}: {warning_text(warning)}")

    write_json(os.path.join(out_dir, REPORT_NAME), {"exported": exported, "failed": failed})
    return len(exported), len(failed)


class Toolbox(object):
    def __init__(self):
        self.label = "Stands To JSON"
        self.alias = "standstojson"
        self.tools = [StandsToJSON]


class StandsToJSON(object):
    def __init__(self):
        self.label = "המרת שכבות עומדים מ-OneDrive ל-JSON"
        self.description = ("מאתר קובצי GDB בתיקיית OneDrive, וממיר את שכבת העומדים "
                            "של כל יער לקובץ JSON עבור אפליקציית התובנות.")
        self.canRunInBackground = False

    def getParameterInfo(self):
        p_root = arcpy.Parameter(
            displayName="תיקיית OneDrive עם קובצי ה-GDB", name="root_folder",
            datatype="DEFolder", parameterType="Required", direction="Input")
        p_gdbs = arcpy.Parameter(
            displayName="קובצי GDB להמרה (ריק = כולם)", name="gdbs",
            datatype="GPString", parameterType="Optional", direction="Input", multiValue=True)
        p_gdbs.filter.type = "ValueList"
        p_gdbs.filter.list = []
        p_out = arcpy.Parameter(
            displayName="תיקיית פלט", name="out_folder",
            datatype="DEFolder", parameterType="Required", direction="Input")
        return [p_root, p_gdbs, p_out]

    def isLicensed(self):
        return True

    def updateParameters(self, parameters):
        p_root, p_gdbs = parameters[0], parameters[1]
        if p_root.altered and not p_root.hasBeenValidated:
            root = p_root.valueAsText
            found = find_gdbs(root) if root and os.path.isdir(root) else []
            p_gdbs.filter.list = [gdb_label(g, root) for g in found]
            p_gdbs.value = None

    def updateMessages(self, parameters):
        p_root, p_gdbs = parameters[0], parameters[1]
        if p_root.valueAsText and os.path.isdir(p_root.valueAsText) and not p_gdbs.filter.list:
            p_root.setWarningMessage("לא נמצאו קובצי GDB בתיקייה הזאת.")

    def execute(self, parameters, messages):
        root, out_dir = parameters[0].valueAsText, parameters[2].valueAsText
        gdbs = find_gdbs(root)
        selected = set(parameters[1].values or [])
        if selected:
            gdbs = [g for g in gdbs if gdb_label(g, root) in selected]
        if not gdbs:
            arcpy.AddError("לא נמצאו קובצי GDB בתיקייה.")
            return
        exported, failed = export_forests(gdbs, root, out_dir)
        arcpy.AddMessage(f"\nסיכום: יוצאו {exported} יערות, {failed} קובצי GDB לא יוצאו. תיקיית הפלט: {out_dir}")
        arcpy.AddMessage(f"השגיאות והאזהרות נשמרו בקובץ {REPORT_NAME}")
        if not exported:
            arcpy.AddError("לא יוצא אף יער.")

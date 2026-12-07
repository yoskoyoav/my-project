# -*- coding: utf-8 -*-
"""
StreamBanks.pyt - חלוקת אזור הנחל (באפר) לגדה ימנית ושמאלית, לפי מקטעי השכבה
============================================================================
קלט : שכבה קווית של נחל, מחולקת למקטעים (כיוון הדיגיטציה = כיוון הזרימה)
פלט : פוליגונים - לכל מקטע בקלט: פוליגון גדה ימין ופוליגון גדה שמאל.
      כל תכונות המקטע המקורי מועתקות לפוליגונים.

שיטת העבודה:
  1. איחוד המקטעים לקו נחל רציף (Dissolve / UNSPLIT_LINES).
  2. באפר FULL עם קצוות FLAT סביב הקו הרציף (אין "כובעים" עגולים בין מקטעים).
  3. חיתוך הבאפר בעזרת קו הנחל -> גדה ימנית וגדה שמאלית (ללא חפיפה וללא רווח).
  4. חלוקה למקטעים: נקודות דגימה לאורך כל מקטע -> פוליגוני Thiessen ->
     איחוד לפי מקטע. גבול החלוקה בין מקטעים סמוכים הוא קו הניצב לנחל
     בנקודת החיבור, והחלוקה היא מחיצה מלאה (אין חפיפות/רווחים).
  5. חיתוך כל גדה בתא של כל מקטע.
"""
import math
import os
import arcpy

RESERVED = {"SRC_OID", "STREAM_ID", "STREAM_NAME", "BANK", "BANK_HEB", "AREA_M2"}
TYPE_MAP = {"String": "TEXT", "Integer": "LONG", "SmallInteger": "SHORT",
            "Double": "DOUBLE", "Single": "FLOAT", "Date": "DATE"}


class Toolbox(object):
    def __init__(self):
        self.label = "Stream Banks"
        self.alias = "streambanks"
        self.tools = [StreamBanks]


class StreamBanks(object):
    def __init__(self):
        self.label = u"חלוקת גדות נחל (ימין / שמאל) לפי מקטעים"
        self.description = (u"יוצר באפר סביב הנחל, מחלק אותו לגדה ימנית ושמאלית "
                            u"לפי כיוון הזרימה, ומפצל כל גדה לפי מקטעי שכבת הקלט.")
        self.canRunInBackground = False

    # ------------------------------------------------------------------
    def getParameterInfo(self):
        p_in = arcpy.Parameter(
            displayName=u"שכבת נחל (קווית, מחולקת למקטעים)", name="in_streams",
            datatype="GPFeatureLayer", parameterType="Required", direction="Input")
        p_in.filter.list = ["Polyline"]

        p_out = arcpy.Parameter(
            displayName=u"שכבת פלט (גדות)", name="out_banks",
            datatype="DEFeatureClass", parameterType="Required", direction="Output")

        p_dist = arcpy.Parameter(
            displayName=u"רוחב כל גדה (מטרים)", name="distance",
            datatype="GPDouble", parameterType="Required", direction="Input")
        p_dist.value = 100

        p_name = arcpy.Parameter(
            displayName=u"שדה שם נחל (אופציונלי - איחוד קטעים לפי שם)", name="name_field",
            datatype="Field", parameterType="Optional", direction="Input")
        p_name.parameterDependencies = [p_in.name]

        p_rev = arcpy.Parameter(
            displayName=u"היפוך כיוון הקווים (אם הדיגיטציה נגד כיוון הזרימה)",
            name="reverse", datatype="GPBoolean", parameterType="Optional",
            direction="Input")
        p_rev.value = False

        return [p_in, p_out, p_dist, p_name, p_rev]

    def isLicensed(self):
        return True

    def updateParameters(self, parameters):
        return

    def updateMessages(self, parameters):
        return

    # ------------------------------------------------------------------
    @staticmethod
    def _extend(pts, d):
        """מאריך את הקו ב-d מטר בכל קצה (בכיוון המשיק) כדי שיחצה את הבאפר."""
        def unit(a, b):
            dx, dy = b.X - a.X, b.Y - a.Y
            l = math.hypot(dx, dy)
            return dx / l, dy / l

        def far(a, b):
            return math.hypot(a.X - b.X, a.Y - b.Y) >= 1.0

        i = 1
        while i < len(pts) - 1 and not far(pts[0], pts[i]):
            i += 1
        ux, uy = unit(pts[i], pts[0])
        start = arcpy.Point(pts[0].X + ux * d, pts[0].Y + uy * d)

        j = len(pts) - 2
        while j > 0 and not far(pts[-1], pts[j]):
            j -= 1
        ux, uy = unit(pts[j], pts[-1])
        end = arcpy.Point(pts[-1].X + ux * d, pts[-1].Y + uy * d)
        return [start] + pts + [end]

    @staticmethod
    def _split_banks(flow_line, cutter, dist, sr):
        """מחזיר (שמאל, ימין) - פוליגונים של שתי הגדות של קו נחל רציף אחד."""
        buf = arcpy.analysis.Buffer(
            flow_line, arcpy.Geometry(), "{} Meters".format(dist),
            "FULL", "FLAT", "NONE")[0]
        arcpy.management.CopyFeatures([buf.boundary(), cutter], "memory/cut")
        arcpy.management.FeatureToPolygon("memory/cut", "memory/pieces", "0.05 Meters")

        left = right = None
        with arcpy.da.SearchCursor("memory/pieces", ["SHAPE@"]) as sc:
            for (piece,) in sc:
                is_right = cutter.queryPointAndDistance(piece.labelPoint)[3]
                if is_right:
                    right = piece if right is None else right.union(piece)
                else:
                    left = piece if left is None else left.union(piece)
        return buf, left, right

    # ------------------------------------------------------------------
    def execute(self, parameters, messages):
        in_fc = parameters[0].value
        out_fc = parameters[1].valueAsText
        dist = float(parameters[2].value)
        name_field = parameters[3].valueAsText
        reverse = bool(parameters[4].value)

        arcpy.env.overwriteOutput = True
        arcpy.env.outputZFlag = "Disabled"
        arcpy.env.outputMFlag = "Disabled"

        # --- מערכת קואורדינטות מטרית ---
        sr_in = arcpy.Describe(in_fc).spatialReference
        src = in_fc
        work_sr = sr_in
        if sr_in.type != "Projected":
            work_sr = arcpy.SpatialReference(2039)  # ITM
            messages.addWarningMessage(
                u"השכבה אינה במערכת מטרית - מוקרנת ל-Israel TM Grid (2039). הפלט יהיה ב-ITM.")
            src = arcpy.management.Project(in_fc, "memory/proj", work_sr)

        # --- שדות להעתקה מהמקטעים ---
        copy_fields = []
        for f in arcpy.ListFields(src):
            if (f.type in TYPE_MAP and f.name.upper() not in RESERVED
                    and f.name.lower() not in ("shape_length", "shape_area")):
                copy_fields.append(f)
        copy_names = [f.name for f in copy_fields]

        # --- קריאת המקטעים ---
        segs = []
        with arcpy.da.SearchCursor(src, ["OID@", "SHAPE@"] + copy_names) as sc:
            for r in sc:
                if r[1] is not None and r[1].length > 0:
                    segs.append(r)
        messages.addMessage(u"נקראו {} מקטעים.".format(len(segs)))

        # --- שלב 1: איחוד לקווי נחל רציפים ---
        arcpy.management.Dissolve(
            src, "memory/diss", name_field if name_field else None, None,
            "SINGLE_PART", "UNSPLIT_LINES")
        dfields = ["SHAPE@"] + ([name_field] if name_field else [])
        streams = [(r[0], r[1] if name_field else None)
                   for r in arcpy.da.SearchCursor("memory/diss", dfields)]

        # שיוך כל מקטע לנחל הרציף הקרוב אליו (לפי נקודת אמצע המקטע)
        stream_segs = [[] for _ in streams]
        for s in segs:
            mid = s[1].positionAlongLine(0.5, True)
            best = min(range(len(streams)), key=lambda i: streams[i][0].distanceTo(mid))
            stream_segs[best].append(s)

        # --- שכבת פלט ---
        out_dir, out_name = os.path.split(out_fc)
        arcpy.management.CreateFeatureclass(out_dir, out_name, "POLYGON",
                                            spatial_reference=work_sr)
        arcpy.management.AddField(out_fc, "SRC_OID", "LONG")
        arcpy.management.AddField(out_fc, "STREAM_ID", "LONG")
        arcpy.management.AddField(out_fc, "STREAM_NAME", "TEXT", field_length=255)
        arcpy.management.AddField(out_fc, "BANK", "TEXT", field_length=10)
        arcpy.management.AddField(out_fc, "BANK_HEB", "TEXT", field_length=10)
        arcpy.management.AddField(out_fc, "AREA_M2", "DOUBLE")
        for f in copy_fields:
            if f.type == "String":
                arcpy.management.AddField(out_fc, f.name, "TEXT", field_length=f.length)
            else:
                arcpy.management.AddField(out_fc, f.name, TYPE_MAP[f.type])

        out_fields = (["SHAPE@", "SRC_OID", "STREAM_ID", "STREAM_NAME", "BANK",
                       "BANK_HEB", "AREA_M2"] + copy_names)

        spacing = max(1.0, dist / 20.0)   # מרווח נקודות הדגימה לאורך המקטע
        arcpy.SetProgressor("step", u"מעבד נחלים...", 0, len(streams), 1)

        with arcpy.da.InsertCursor(out_fc, out_fields) as ic:
            for sid, (stream_line, stream_name) in enumerate(streams, start=1):
                segs_here = stream_segs[sid - 1]
                if not segs_here or stream_line is None or stream_line.length == 0:
                    arcpy.SetProgressorPosition()
                    continue

                pts = [p for p in stream_line.getPart(0) if p]
                if reverse:
                    pts = pts[::-1]
                if len(pts) < 2:
                    arcpy.SetProgressorPosition()
                    continue

                cutter = arcpy.Polyline(
                    arcpy.Array(self._extend(pts, dist * 1.1 + 10)), work_sr)
                flow_line = arcpy.Polyline(arcpy.Array(pts), work_sr)

                # --- שלבים 2-3: גדה ימנית ושמאלית של הנחל הרציף ---
                buf, left, right = self._split_banks(flow_line, cutter, dist, work_sr)
                banks = ((left, "LEFT", u"שמאל"), (right, "RIGHT", u"ימין"))

                # --- שלב 4: תאי חלוקה לפי מקטע (Thiessen) ---
                cells = {}
                if len(segs_here) > 1:
                    arcpy.management.CreateFeatureclass("memory", "pts", "POINT",
                                                        spatial_reference=work_sr)
                    arcpy.management.AddField("memory/pts", "SEG_IDX", "LONG")
                    with arcpy.da.InsertCursor("memory/pts", ["SHAPE@", "SEG_IDX"]) as pc:
                        for k, s in enumerate(segs_here):
                            L = s[1].length
                            n = max(1, int(math.ceil(L / spacing)))
                            # נקודות באמצעי תתי-קטעים: אין נקודה בדיוק בצמתים,
                            # ולכן קו החלוקה בין מקטעים עובר בדיוק בצומת
                            for i in range(n):
                                pc.insertRow([s[1].positionAlongLine((i + 0.5) * L / n), k])
                    e = buf.extent
                    big = arcpy.Extent(e.XMin - dist, e.YMin - dist,
                                       e.XMax + dist, e.YMax + dist)
                    with arcpy.EnvManager(extent=big):
                        arcpy.analysis.CreateThiessenPolygons("memory/pts", "memory/thi", "ALL")
                    arcpy.management.Dissolve("memory/thi", "memory/thi_d", "SEG_IDX")
                    with arcpy.da.SearchCursor("memory/thi_d", ["SHAPE@", "SEG_IDX"]) as tc:
                        for geom, k in tc:
                            cells[k] = geom

                # --- שלב 5: חיתוך כל גדה בתא של כל מקטע ---
                for k, s in enumerate(segs_here):
                    cell = cells.get(k)
                    for geom, bank, heb in banks:
                        if geom is None:
                            continue
                        if len(segs_here) == 1:
                            part = geom
                        elif cell is None:
                            continue
                        else:
                            part = cell.intersect(geom, 4)
                        if part is None or part.area <= 0:
                            continue
                        ic.insertRow([part, s[0], sid, stream_name, bank, heb, part.area]
                                     + list(s[2:]))

                arcpy.SetProgressorPosition()

        for tmp in ("memory/diss", "memory/proj", "memory/cut", "memory/pieces",
                    "memory/pts", "memory/thi", "memory/thi_d"):
            if arcpy.Exists(tmp):
                arcpy.management.Delete(tmp)

        messages.addMessage(u"הסתיים. פלט: גדות ימין/שמאל לכל מקטע ({} מקטעים).".format(len(segs)))

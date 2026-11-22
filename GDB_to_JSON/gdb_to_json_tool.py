import arcpy
import os

def main():
    # -------------------------------------------------------------------
    # קבלת פרמטרים מה-Tool Dialog
    # -------------------------------------------------------------------
    gdb             = arcpy.GetParameterAsText(0)   # Workspace (GDB)
    out_dir         = arcpy.GetParameterAsText(1)   # Output Folder
    selected_fcs    = arcpy.GetParameter(2)          # Multi-Value String – שכבות לייצוא
    use_geojson_str = arcpy.GetParameterAsText(3)   # Boolean – GeoJSON?

    use_geojson = "GEOJSON" if use_geojson_str == "true" else "NO_GEOJSON"

    # -------------------------------------------------------------------
    # הכנת תיקיית הפלט
    # -------------------------------------------------------------------
    os.makedirs(out_dir, exist_ok=True)

    # -------------------------------------------------------------------
    # קביעת רשימת FC לייצוא
    # -------------------------------------------------------------------
    arcpy.env.workspace = gdb
    all_fcs = arcpy.ListFeatureClasses()

    if not all_fcs:
        arcpy.AddWarning("לא נמצאו Feature Classes ב-GDB שנבחר.")
        return

    # אם המשתמש בחר שכבות ספציפיות – השתמש בהן; אחרת ייצא הכל
    if selected_fcs and len(selected_fcs) > 0:
        fcs_to_export = [str(fc) for fc in selected_fcs]
        arcpy.AddMessage(f"שכבות שנבחרו לייצוא: {', '.join(fcs_to_export)}")
    else:
        fcs_to_export = all_fcs
        arcpy.AddMessage("לא נבחרו שכבות ספציפיות – מייצא את כל השכבות.")

    # -------------------------------------------------------------------
    # ייצוא
    # -------------------------------------------------------------------
    arcpy.SetProgressor("step", "מייצא Feature Classes...", 0, len(fcs_to_export), 1)

    errors = []
    for fc in fcs_to_export:
        arcpy.SetProgressorLabel(f"מייצא: {fc}")
        try:
            out_json = os.path.join(out_dir, f"{fc}.json")
            arcpy.conversion.FeaturesToJSON(
                in_features=fc,
                out_json_file=out_json,
                format_json="FORMATTED",
                include_z_values="NO_Z_VALUES",
                include_m_values="NO_M_VALUES",
                geoJSON=use_geojson
            )
            arcpy.AddMessage(f"✓ יוצא {fc}  →  {out_json}")
        except Exception as e:
            arcpy.AddWarning(f"✗ שגיאה בייצוא {fc}: {str(e)}")
            errors.append(fc)
        finally:
            arcpy.SetProgressorPosition()

    arcpy.ResetProgressor()

    # -------------------------------------------------------------------
    # סיכום
    # -------------------------------------------------------------------
    total    = len(fcs_to_export)
    exported = total - len(errors)
    arcpy.AddMessage(f"\nסיכום: יוצאו {exported}/{total} Feature Classes לתיקייה: {out_dir}")
    if errors:
        arcpy.AddWarning("FC שנכשלו: " + ", ".join(errors))

    arcpy.SetParameterAsText(4, out_dir)


if __name__ == "__main__":
    main()
import { AlertTriangle } from "lucide-react";

// Data problems that GDB_to_JSON/StandsToJSON.pyt found while converting the
// forest. Files exported any other way have no `warnings`, and show nothing.
export function ForestWarnings({ warnings }) {
  if (!Array.isArray(warnings) || warnings.length === 0) return null;
  return (
    <section aria-label="אזהרות על נתוני היער" className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 text-sm text-amber-900">
      <h2 className="font-semibold flex items-center gap-2 mb-2">
        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
        בעיות בנתונים שעשויות להשפיע על התובנות
      </h2>
      <ul className="space-y-2">
        {warnings.map((w) => (
          <li key={`${w.message} ${w.objectIds}`}>
            <p className="break-words">{w.message}</p>
            {w.objectIds?.length > 0 && (
              <details className="mt-1 text-xs text-amber-800">
                <summary className="cursor-pointer w-fit">הצג מספרי עומדים (OBJECTID)</summary>
                <p className="mt-1">{w.objectIds.join(', ')}</p>
              </details>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

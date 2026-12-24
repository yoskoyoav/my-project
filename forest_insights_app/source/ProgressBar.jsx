// value: 0-1, or null when the amount left is unknown (the bar then slides).
export default function ProgressBar({ value, label }) {
  const percent = value === null ? null : Math.floor(value * 100);
  return (
    <div className="mb-4">
      <div className="flex justify-between text-sm text-gray-600 mb-1">
        <span>{label}...</span>
        {percent !== null && <span className="font-semibold text-green-700 tabular-nums">{percent}%</span>}
      </div>
      <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent ?? undefined}
        className="h-2.5 bg-gray-200 rounded-full overflow-hidden">
        {percent === null
          ? <div className="progress-unknown h-full w-1/3 bg-green-600 rounded-full" />
          : <div className="h-full bg-green-600 rounded-full transition-[width] duration-150" style={{ width: `${percent}%` }} />}
      </div>
    </div>
  );
}

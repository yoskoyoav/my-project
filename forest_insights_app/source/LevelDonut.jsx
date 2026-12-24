import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

// Same colours as the index charts in the reference KKL report.
const LEVEL_COLORS = {
  'אין': '#d4d4d4', 'זניח': '#66bb6a', 'מועט': '#b2dfb8', 'בינוני': '#ede574', 'גבוה': '#ffab82', 'גבוה מאוד': '#ff6b7a',
};
const pctLabel = (pct) => pct > 0 ? `${pct}%` : '<1%';

// The legend carries the numbers: labels around the ring collide when
// neighbouring slices are small.
export default function LevelDonut({ levels }) {
  return (
    <div className="flex items-center gap-4">
      <div className="flex-1 min-w-0" dir="ltr">
        <ResponsiveContainer width="100%" height={210}>
          <PieChart>
            <Pie data={levels} dataKey="area" nameKey="level" innerRadius="55%" outerRadius="95%"
              startAngle={90} endAngle={-270} stroke="#fff" strokeWidth={2} isAnimationActive={false}>
              {levels.map(l => <Cell key={l.level} fill={LEVEL_COLORS[l.level]} />)}
            </Pie>
            <Tooltip formatter={(_, name, item) => [pctLabel(item.payload.percentage), name]} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="space-y-1.5 text-sm text-gray-700 shrink-0">
        {levels.map(l => (
          <li key={l.level} className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-sm shrink-0" style={{ background: LEVEL_COLORS[l.level] }} />
            <span className="flex-1">{l.level}</span>
            <span className="font-semibold" dir="ltr">{pctLabel(l.percentage)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

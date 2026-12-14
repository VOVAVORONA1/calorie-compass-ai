import { gaugeColor } from "@/lib/store";

const colorVar = { over: "var(--destructive)", high: "var(--warning)", start: "var(--success)", empty: "var(--muted-foreground)" };

export function Gauge({ value, goal }: { value: number; goal: number }) {
  const ratio = goal > 0 ? Math.min(value / goal, 1.25) / 1.25 : 0;
  const state = gaugeColor(value, goal);
  const color = colorVar[state];
  // 240° arc
  const r = 110, cx = 140, cy = 140, start = 150, sweep = 240;
  const pt = (deg: number) => {
    const a = (deg * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
  };
  const arc = (from: number, to: number) => {
    const [x1, y1] = pt(from), [x2, y2] = pt(to);
    return `M ${x1} ${y1} A ${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2} ${y2}`;
  };
  const end = start + sweep * ratio;
  const goalDeg = start + sweep / 1.25;
  const needle = pt(end);
  const ticks = Array.from({ length: 25 }, (_, i) => start + (sweep / 24) * i);
  return (
    <div className="relative mx-auto w-full max-w-[320px]">
      <svg viewBox="0 0 280 240" className="w-full">
        <path d={arc(start, start + sweep)} stroke="var(--secondary)" strokeWidth="18" fill="none" strokeLinecap="round" />
        {ratio > 0.001 && (
          <path d={arc(start, end)} stroke={color} strokeWidth="18" fill="none" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 8px ${color})`, transition: "all .6s" }} />
        )}
        {ticks.map((d, i) => {
          const a = (d * Math.PI) / 180;
          const r1 = i % 4 === 0 ? 86 : 91;
          return <line key={i} x1={cx + r1 * Math.cos(a)} y1={cy + r1 * Math.sin(a)} x2={cx + 96 * Math.cos(a)} y2={cy + 96 * Math.sin(a)} stroke="var(--muted-foreground)" strokeOpacity=".5" strokeWidth="1.5" />;
        })}
        <circle cx={pt(goalDeg)[0]} cy={pt(goalDeg)[1]} r="5" fill="var(--primary)" />
        <line x1={cx} y1={cy} x2={cx + (needle[0] - cx) * 0.42} y2={cy + (needle[1] - cy) * 0.42} stroke={color} strokeWidth="3" strokeLinecap="round" style={{ transition: "all .6s" }} />
        <circle cx={cx} cy={cy} r="7" fill={color} />
      </svg>
      <div className="absolute inset-x-0 top-[58%] text-center">
        <div className="text-5xl font-bold tabular-nums transition-colors" style={{ color }} data-testid="kcal-value">
          {Math.round(value)}
        </div>
        <div className="text-sm text-muted-foreground">из {goal} ккал</div>
      </div>
    </div>
  );
}

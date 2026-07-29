"use client";

import {
  Bar, BarChart, Area, AreaChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid,
} from "recharts";

interface Task {
  id: number;
  status: string;
  created_at: string;
}

// Generate last-7-days data from real tasks
function buildWeeklyData(tasks: Task[]) {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const now = new Date();
  const buckets = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(now.getDate() - (6 - i));
    return { name: days[d.getDay()], total: 0, date: d.toDateString() };
  });

  tasks.forEach((t) => {
    const taskDate = new Date(t.created_at).toDateString();
    const bucket = buckets.find((b) => b.date === taskDate);
    if (bucket) bucket.total += 1;
  });

  return buckets;
}

// Build success rate over last 7 days
function buildSuccessRateData(tasks: Task[]) {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const now = new Date();
  const result = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(now.getDate() - (6 - i));
    const dateStr = d.toDateString();
    const dayTasks = tasks.filter((t) => new Date(t.created_at).toDateString() === dateStr);
    const completed = dayTasks.filter((t) => t.status === "completed").length;
    const rate = dayTasks.length > 0 ? Math.round((completed / dayTasks.length) * 100) : null;
    return { name: days[d.getDay()], rate };
  });
  return result;
}

const ChartTooltip = ({
  active, payload, label,
}: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-popover border border-border rounded-lg px-3 py-2 shadow-lg">
        <p className="text-[10px] font-medium text-muted-foreground mb-0.5">{label}</p>
        <p className="text-sm font-semibold">{payload[0].value} tasks</p>
      </div>
    );
  }
  return null;
};

const RateTooltip = ({
  active, payload, label,
}: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) => {
  if (active && payload && payload.length && payload[0].value !== null) {
    return (
      <div className="bg-popover border border-border rounded-lg px-3 py-2 shadow-lg">
        <p className="text-[10px] font-medium text-muted-foreground mb-0.5">{label}</p>
        <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">{payload[0].value}%</p>
      </div>
    );
  }
  return null;
};

export function OverviewChart({ tasks = [] }: { tasks?: Task[] }) {
  const data = buildWeeklyData(tasks);
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data} barCategoryGap="25%">
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
        <XAxis
          dataKey="name"
          stroke="#a1a1aa"
          fontSize={11}
          fontWeight={600}
          tickLine={false}
          axisLine={false}
          dy={6}
        />
        <YAxis
          stroke="#a1a1aa"
          fontSize={11}
          fontWeight={600}
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
          width={22}
        />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: "#27272a", opacity: 0.6 }} />
        <Bar
          dataKey="total"
          fill="#f59e0b"
          radius={[6, 6, 0, 0]}
          maxBarSize={28}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function SuccessRateChart({ tasks = [] }: { tasks?: Task[] }) {
  const data = buildSuccessRateData(tasks);
  const hasData = data.some((d) => d.rate !== null);
  const displayData = hasData
    ? data.map((d) => ({ ...d, rate: d.rate ?? 0 }))
    : data.map((_, i) => ({ name: data[i].name, rate: 0 }));

  return (
    <ResponsiveContainer width="100%" height={200}>
      <AreaChart data={displayData}>
        <defs>
          <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity={0.4} />
            <stop offset="100%" stopColor="#10b981" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
        <XAxis
          dataKey="name"
          stroke="#a1a1aa"
          fontSize={11}
          fontWeight={600}
          tickLine={false}
          axisLine={false}
          dy={6}
        />
        <YAxis
          stroke="#a1a1aa"
          fontSize={11}
          fontWeight={600}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v) => `${v}%`}
          domain={[0, 100]}
          width={32}
        />
        <Tooltip content={<RateTooltip />} />
        <Area
          type="monotone"
          dataKey="rate"
          stroke="#10b981"
          strokeWidth={2.5}
          fill="url(#areaFill)"
          dot={{ r: 3, fill: "#10b981", strokeWidth: 0 }}
          activeDot={{ r: 6, fill: "#10b981", stroke: "#09090b", strokeWidth: 2 }}
          connectNulls={true}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

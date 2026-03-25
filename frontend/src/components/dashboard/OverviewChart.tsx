"use client";

import {
    Bar,
    BarChart,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
    CartesianGrid,
} from "recharts";

const data = [
    { name: "Mon", total: Math.floor(Math.random() * 50) + 10 },
    { name: "Tue", total: Math.floor(Math.random() * 50) + 10 },
    { name: "Wed", total: Math.floor(Math.random() * 50) + 10 },
    { name: "Thu", total: Math.floor(Math.random() * 50) + 10 },
    { name: "Fri", total: Math.floor(Math.random() * 50) + 10 },
    { name: "Sat", total: Math.floor(Math.random() * 50) + 10 },
    { name: "Sun", total: Math.floor(Math.random() * 50) + 10 },
];

export function OverviewChart() {
    return (
        <ResponsiveContainer width="100%" height={350}>
            <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis
                    dataKey="name"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                />
                <YAxis
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => `${value}`}
                />
                <Tooltip
                    cursor={{ fill: "hsl(var(--muted))" }}
                    contentStyle={{
                        backgroundColor: "hsl(var(--background))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "var(--radius)",
                    }}
                />
                <Bar
                    dataKey="total"
                    fill="currentColor"
                    radius={[4, 4, 0, 0]}
                    className="fill-primary"
                />
            </BarChart>
        </ResponsiveContainer>
    );
}

const successData = [
    { time: "00:00", rate: 85 },
    { time: "04:00", rate: 88 },
    { time: "08:00", rate: 92 },
    { time: "12:00", rate: 90 },
    { time: "16:00", rate: 95 },
    { time: "20:00", rate: 94 },
    { time: "24:00", rate: 96 },
];

export function SuccessRateChart() {
    return (
        <ResponsiveContainer width="100%" height={350}>
            <LineChart data={successData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis
                    dataKey="time"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                />
                <YAxis
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => `${value}%`}
                />
                <Tooltip
                    contentStyle={{
                        backgroundColor: "hsl(var(--background))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "var(--radius)",
                    }}
                />
                <Line
                    type="monotone"
                    dataKey="rate"
                    stroke="currentColor"
                    strokeWidth={2}
                    dot={false}
                    className="stroke-primary"
                />
            </LineChart>
        </ResponsiveContainer>
    );
}

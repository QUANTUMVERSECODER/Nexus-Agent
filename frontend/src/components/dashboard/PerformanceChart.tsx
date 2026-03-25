"use client";

import {
    Bar,
    BarChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
    CartesianGrid,
    Legend,
} from "recharts";

const performanceData = [
    { name: "Planner", avgTime: 12, efficiency: 98 },
    { name: "Browser", avgTime: 45, efficiency: 85 },
    { name: "Parser", avgTime: 8, efficiency: 95 },
    { name: "Analyzer", avgTime: 24, efficiency: 92 },
];

export function PerformanceChart() {
    return (
        <ResponsiveContainer width="100%" height={350}>
            <BarChart data={performanceData}>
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
                />
                <Tooltip
                    cursor={{ fill: "hsl(var(--muted))" }}
                    contentStyle={{
                        backgroundColor: "hsl(var(--background))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "var(--radius)",
                    }}
                />
                <Legend />
                <Bar dataKey="avgTime" name="Avg Time (s)" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
                <Bar dataKey="efficiency" name="Efficiency Score" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
            </BarChart>
        </ResponsiveContainer>
    );
}

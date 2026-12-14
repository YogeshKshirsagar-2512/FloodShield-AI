'use client';

import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { NormalizedFloodEvent, SeverityLevel } from '@/types/event';
import { useSimulation } from '@/components/shared/SimulationProvider';

const SEVERITY_FILL: Record<SeverityLevel, string> = {
  Low: '#15803D',
  Moderate: '#B45309',
  High: '#C2410C',
  Severe: '#B91C1C',
};

const BAR_SERIES_COLORS = ['#2878B9'];

export function RiskCharts({ events }: { events: NormalizedFloodEvent[] }) {
  const { hydrated } = useSimulation();
  const severityCounts: { name: SeverityLevel; count: number }[] = (
    ['Low', 'Moderate', 'High', 'Severe'] as SeverityLevel[]
  ).map((sev) => ({
    name: sev,
    count: events.filter((e) => e.severity === sev).length,
  }));

  const stateCountsMap = new Map<string, { state: string; events: number; avgScore: number; totalScore: number }>();
  events.forEach((ev) => {
    const key = ev.state || 'Unspecified';
    const curr = stateCountsMap.get(key) || {
      state: key,
      events: 0,
      avgScore: 0,
      totalScore: 0,
    };
    curr.events += 1;
    curr.totalScore += ev.riskScore;
    curr.avgScore = Math.round(curr.totalScore / curr.events);
    stateCountsMap.set(key, curr);
  });

  const topRegions = Array.from(stateCountsMap.values())
    .sort((a, b) => b.avgScore - a.avgScore)
    .slice(0, 7);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Severity Distribution */}
      <div className="rounded-md border border-[#DCE4EC] bg-white p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Simulated Severity Distribution
            </h3>
            <p className="text-xs text-slate-500">
              Breakdown across {events.length} processed flood records
            </p>
          </div>
          <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
            Rule-Based Score
          </span>
        </div>
        <div className="h-56 w-full">
          {hydrated ? (
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <PieChart>
                <Pie
                  data={severityCounts}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={78}
                  paddingAngle={3}
                >
                  {severityCounts.map((entry) => (
                    <Cell key={entry.name} fill={SEVERITY_FILL[entry.name]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => [`${value} simulated event(s)`, 'Count']}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full w-full rounded-md bg-[#F5F7FA]" />
          )}
        </div>
        <div className="grid grid-cols-4 gap-2 mt-2 text-center text-xs">
          {severityCounts.map((item) => (
            <div
              key={item.name}
              className="rounded-lg border border-slate-100 bg-slate-50 py-1.5 px-2"
            >
              <div className="font-semibold text-slate-900">{item.count}</div>
              <div
                className="text-[11px] font-medium"
                style={{ color: SEVERITY_FILL[item.name] }}
              >
                {item.name}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Regional Risk Score Comparison */}
      <div className="rounded-md border border-[#DCE4EC] bg-white p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Average Simulated Risk Score by State / Region
            </h3>
            <p className="text-xs text-slate-500">
              Top regions ranked by transparent rule-based risk score (0–100)
            </p>
          </div>
        </div>
        <div className="h-64 w-full">
          {hydrated ? (
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart
                data={topRegions}
                margin={{ top: 8, right: 12, left: -12, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="state"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  angle={-18}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip
                  formatter={(value) => [`${value}/100`, 'Avg Simulated Risk']}
                />
                <Bar dataKey="avgScore" radius={[5, 5, 0, 0]}>
                  {topRegions.map((entry, idx) => (
                    <Cell
                      key={entry.state}
                      fill={BAR_SERIES_COLORS[idx % BAR_SERIES_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full w-full rounded-md bg-[#F5F7FA]" />
          )}
        </div>
      </div>
    </div>
  );
}

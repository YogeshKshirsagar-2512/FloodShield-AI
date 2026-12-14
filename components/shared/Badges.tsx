'use client';

import React from 'react';
import { SeverityLevel } from '@/types/event';
import { SimulatedDeliveryStatus } from '@/types/subscriber';

export function SeverityBadge({
  severity,
  simulated = true,
  size = 'sm',
}: {
  severity: SeverityLevel;
  simulated?: boolean;
  size?: 'sm' | 'md';
}) {
  const styles: Record<SeverityLevel, string> = {
    Low: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    Moderate: 'bg-amber-50 text-amber-800 border-amber-200',
    High: 'bg-orange-50 text-orange-800 border-orange-200',
    Severe: 'bg-red-50 text-red-800 border-red-200',
  };

  const dots: Record<SeverityLevel, string> = {
    Low: 'bg-emerald-600',
    Moderate: 'bg-amber-500',
    High: 'bg-orange-600',
    Severe: 'bg-red-600',
  };

  const sizeClass =
    size === 'md'
      ? 'px-2.5 py-1 text-xs font-medium'
      : 'px-2 py-0.5 text-[11px] font-medium';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border ${sizeClass} ${styles[severity]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${dots[severity]}`} />
      <span>
        {severity}
        {simulated ? ' (Simulated)' : ''}
      </span>
    </span>
  );
}

export function DeliveryStatusBadge({ status }: { status: SimulatedDeliveryStatus }) {
  const styles: Record<SimulatedDeliveryStatus, string> = {
    Queued: 'bg-slate-100 text-[#526174] border-[#DCE4EC]',
    'Sent (Simulated)': 'bg-[#EAF2F9] text-[#2878B9] border-[#C5DBFC]',
    'Delivered (Simulated)': 'bg-emerald-50 text-emerald-800 border-emerald-200',
    'Failed (Simulated)': 'bg-red-50 text-red-800 border-red-200',
  };

  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium ${styles[status]}`}
    >
      {status}
    </span>
  );
}

export function SimulationTag({ label = 'Simulation' }: { label?: string }) {
  return (
    <span className="inline-flex items-center rounded border border-[#DCE4EC] bg-[#EAF2F9] px-2 py-0.5 text-[11px] font-medium text-[#2878B9]">
      {label}
    </span>
  );
}

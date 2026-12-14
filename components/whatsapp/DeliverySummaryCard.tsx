'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { WhatsAppDeliveryRecord } from '@/types/subscriber';
import { DeliveryStatusBadge } from '@/components/shared/Badges';

interface DeliverySummaryCardProps {
  records: WhatsAppDeliveryRecord[];
}

export function DeliverySummaryCard({ records }: DeliverySummaryCardProps) {
  if (records.length === 0) return null;

  const selectedCount = records.length;
  const sentCount = records.filter(
    (r) =>
      r.status === 'Sent (Simulated)' || r.status === 'Delivered (Simulated)'
  ).length;
  const deliveredCount = records.filter(
    (r) => r.status === 'Delivered (Simulated)'
  ).length;
  const failedCount = records.filter(
    (r) => r.status === 'Failed (Simulated)'
  ).length;

  return (
    <section
      aria-label="Simulated delivery result summary"
      className="rounded-md border border-[#DCE4EC] bg-white p-4 space-y-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE4EC] pb-2.5">
        <div>
          <h3 className="text-[14px] font-semibold text-[#182536]">
            Simulation delivery results
          </h3>
          <p className="text-xs text-[#526174]">
            Local simulator output only — no real WhatsApp API request was made.
          </p>
        </div>
        <Link
          href="/history"
          className="inline-flex items-center gap-1 text-xs font-medium text-[#2878B9] hover:underline"
        >
          View in Alert History <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#DCE4EC] border border-[#DCE4EC] rounded tabular-nums">
        <div className="p-3">
          <div className="text-[11px] text-[#526174]">Recipients selected</div>
          <div className="text-lg font-semibold text-[#182536]">
            {selectedCount}
          </div>
        </div>
        <div className="p-3">
          <div className="text-[11px] text-[#526174]">Simulated sent</div>
          <div className="text-lg font-semibold text-[#2878B9]">
            {sentCount}
          </div>
        </div>
        <div className="p-3">
          <div className="text-[11px] text-[#526174]">Simulated delivered</div>
          <div className="text-lg font-semibold text-emerald-700">
            {deliveredCount}
          </div>
        </div>
        <div className="p-3">
          <div className="text-[11px] text-[#526174]">Failed</div>
          <div className="text-lg font-semibold text-red-700">{failedCount}</div>
        </div>
      </div>

      <div className="divide-y divide-[#DCE4EC] border border-[#DCE4EC] rounded overflow-hidden text-xs">
        {records.map((rec) => (
          <div
            key={rec.id}
            className="px-3 py-2 flex flex-wrap items-center justify-between gap-2"
          >
            <div>
              <span className="font-medium text-[#182536]">
                {rec.recipientName}
              </span>
              <span className="text-[#526174] ml-2">
                {rec.recipientLocation} ({rec.language.toUpperCase()})
              </span>
            </div>
            <DeliveryStatusBadge status={rec.status} />
          </div>
        ))}
      </div>
    </section>
  );
}

'use client';

import React from 'react';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { PrepStageId, PrepStageStatus } from '@/types/data-prep';
import { formatDateTime } from '@/lib/utils/date';

interface PipelineStepperProps {
  activeStage: PrepStageId;
  stageStatuses: Record<PrepStageId, PrepStageStatus>;
  stageCounts: Record<PrepStageId, number | null>;
  onSelectStage: (stage: PrepStageId) => void;
  datasetName: string;
  lastProcessedAt: string | null;
  totalRecords: number;
  acceptedRecords: number;
  reviewRecords: number;
  onRestartPipeline: () => void;
}

const STAGES: { id: PrepStageId; num: string; label: string }[] = [
  { id: 'raw', num: '01', label: 'Raw Data' },
  { id: 'quality', num: '02', label: 'Data Quality' },
  { id: 'cleaning', num: '03', label: 'Cleaning' },
  { id: 'duplicates', num: '04', label: 'Deduplication' },
  { id: 'shortlisting', num: '05', label: 'Flood Shortlisting' },
  { id: 'validation', num: '06', label: 'Validation' },
  { id: 'ai-ready', num: '07', label: 'AI-Ready Data' },
];

function StatusIcon({ status }: { status: PrepStageStatus }) {
  if (status === 'Completed') {
    return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 shrink-0" />;
  }
  if (status === 'In Progress') {
    return (
      <Loader2 className="h-3.5 w-3.5 text-[#2878B9] animate-spin shrink-0" />
    );
  }
  if (status === 'Needs Review') {
    return <AlertTriangle className="h-3.5 w-3.5 text-amber-700 shrink-0" />;
  }
  if (status === 'Failed') {
    return <XCircle className="h-3.5 w-3.5 text-red-700 shrink-0" />;
  }
  return <Clock className="h-3.5 w-3.5 text-[#94A3B8] shrink-0" />;
}

export function PipelineStepper({
  activeStage,
  stageStatuses,
  stageCounts,
  onSelectStage,
  datasetName,
  lastProcessedAt,
  totalRecords,
  acceptedRecords,
  reviewRecords,
  onRestartPipeline,
}: PipelineStepperProps) {
  const completedCount = STAGES.filter(
    (s) =>
      stageStatuses[s.id] === 'Completed' ||
      stageStatuses[s.id] === 'Needs Review'
  ).length;
  const progressPct = Math.round((completedCount / STAGES.length) * 100);

  return (
    <section
      aria-label="Data preparation pipeline"
      className="rounded-md border border-[#DCE4EC] bg-white p-4 space-y-4"
    >
      {/* Pipeline Telemetry Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#DCE4EC] pb-3">
        <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums">
          <div>
            <span className="text-[#526174]">Dataset: </span>
            <strong className="text-[#182536]">
              {datasetName || 'Not loaded'}
            </strong>
          </div>
          <span className="text-[#DCE4EC]">|</span>
          <div>
            <span className="text-[#526174]">Total: </span>
            <strong className="text-[#182536]">{totalRecords}</strong>
          </div>
          <div>
            <span className="text-[#526174]">AI-Ready: </span>
            <strong className="text-emerald-700">{acceptedRecords}</strong>
          </div>
          <div>
            <span className="text-[#526174]">Needs review: </span>
            <strong className="text-amber-800">{reviewRecords}</strong>
          </div>
          {lastProcessedAt && (
            <>
              <span className="text-[#DCE4EC] hidden sm:inline">|</span>
              <div className="text-[#526174]">
                Last run: {formatDateTime(lastProcessedAt)}
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs tabular-nums">
            <div className="w-24 h-1.5 rounded-full bg-[#DCE4EC] overflow-hidden">
              <div
                className="h-full bg-[#2878B9] transition-all duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="font-medium text-[#182536]">
              {completedCount}/{STAGES.length}
            </span>
          </div>

          <button
            type="button"
            onClick={onRestartPipeline}
            className="inline-flex items-center gap-1 rounded border border-[#DCE4EC] bg-white px-2.5 py-1 text-xs font-medium text-[#526174] hover:text-[#182536] hover:bg-[#F3F5F8]"
          >
            <RotateCcw className="h-3 w-3" />
            Restart
          </button>
        </div>
      </div>

      {/* Horizontal Clickable 7-Stage Stepper */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
        {STAGES.map((stage) => {
          const status = stageStatuses[stage.id];
          const count = stageCounts[stage.id];
          const isActive = activeStage === stage.id;

          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => onSelectStage(stage.id)}
              className={`text-left rounded border p-2.5 transition-colors focus:outline-none focus:ring-2 focus:ring-[#2878B9] ${
                isActive
                  ? 'border-[#2878B9] bg-[#EAF2F9]'
                  : 'border-[#DCE4EC] bg-[#F3F5F8]/60 hover:bg-[#F3F5F8]'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-mono text-[#526174]">
                  {stage.num}
                </span>
                <StatusIcon status={status} />
              </div>
              <div
                className={`text-xs font-semibold mt-1 truncate ${
                  isActive ? 'text-[#2878B9]' : 'text-[#182536]'
                }`}
              >
                {stage.label}
              </div>
              <div className="flex items-center justify-between gap-1 mt-1 text-[11px] text-[#526174] tabular-nums">
                <span className="truncate">{status}</span>
                {count !== null && (
                  <span className="font-medium text-[#182536]">{count}</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

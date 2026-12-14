'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  UploadCloud,
  FileSpreadsheet,
  Filter,
  RotateCcw,
  Download,
  AlertTriangle,
  Search,
} from 'lucide-react';
import {
  DatasetColumnMapping,
  DatasetImportSummary,
  ExcludedRecordInfo,
} from '@/types/event';
import {
  EMPTY_COLUMN_MAPPING,
  mapRowsToRawRecords,
  parseCSVContent,
} from '@/lib/data/csv-parser';
import { processRecordsPipeline } from '@/lib/data/normalizer';
import { useSimulation } from '@/components/shared/SimulationProvider';
import { PageHeader } from '@/components/shared/PageHeader';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { formatDateTime } from '@/lib/utils/date';

const SCHEMA_FIELDS: {
  key: keyof DatasetColumnMapping;
  label: string;
  requiredHint?: string;
}[] = [
  { key: 'eventId', label: 'Event ID' },
  { key: 'disasterType', label: 'Disaster Type', requiredHint: 'Flood filter' },
  { key: 'country', label: 'Country' },
  { key: 'state', label: 'State' },
  { key: 'district', label: 'District' },
  { key: 'location', label: 'Location', requiredHint: 'Required' },
  { key: 'latitude', label: 'Latitude' },
  { key: 'longitude', label: 'Longitude' },
  { key: 'eventDate', label: 'Event Date' },
  { key: 'rainfallMm', label: 'Rainfall (mm)' },
  { key: 'riverLevelM', label: 'River Level (m)' },
  { key: 'floodSeverity', label: 'Reported Severity' },
  { key: 'description', label: 'Description', requiredHint: 'Flood filter' },
  { key: 'affectedPopulation', label: 'Affected Population' },
  { key: 'sourceName', label: 'Source Name' },
  { key: 'sourceUrl', label: 'Source URL' },
  { key: 'sourceQuality', label: 'Source Quality' },
  { key: 'lastUpdated', label: 'Last Updated' },
];

export default function DatasetManagementPage() {
  const {
    state,
    importProcessedDataset,
    resetAllDemoData,
    pushToast,
  } = useSimulation();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState<string>('');
  const [fileSize, setFileSize] = useState<number>(0);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<DatasetColumnMapping>({
    ...EMPTY_COLUMN_MAPPING,
  });
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [previewSearch, setPreviewSearch] = useState('');
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const [lastPreviewResult, setLastPreviewResult] = useState<{
    acceptedCount: number;
    filteredOutNonFlood: number;
    invalidRows: number;
    duplicateRows: number;
    excludedRecords: ExcludedRecordInfo[];
  } | null>(null);
  const [importing, setImporting] = useState(false);

  const handleCSVText = (name: string, size: number, text: string) => {
    const parsed = parseCSVContent(text);
    setFileName(name);
    setFileSize(size);
    setHeaders(parsed.headers);
    setRawRows(parsed.rows);
    setMapping(parsed.suggestedMapping);
    setParseErrors(parsed.errors);
    setPreviewSearch('');
    setLastPreviewResult(null);

    pushToast({
      type: 'info',
      title: `Loaded ${name}`,
      description: `${parsed.rows.length} rows and ${parsed.headers.length} columns detected.`,
    });
  };

  const handleFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.csv')) {
      pushToast({
        type: 'error',
        title: 'Unsupported file type',
        description: 'Select a .csv file with a header row.',
      });
      return;
    }
    const text = await file.text();
    handleCSVText(file.name, file.size, text);
  };

  const loadSampleCSV = async () => {
    try {
      const res = await fetch('/sample-kaggle-flood-dataset.csv');
      const text = await res.text();
      handleCSVText(
        'sample-kaggle-flood-dataset.csv',
        new Blob([text]).size,
        text
      );
    } catch {
      pushToast({
        type: 'error',
        title: 'Unable to load sample CSV',
      });
    }
  };

  const runFilterAndImport = async () => {
    if (rawRows.length === 0) return;
    setImporting(true);
    try {
      const mappedRaw = mapRowsToRawRecords(rawRows, mapping, `CSV: ${fileName}`);
      const processed = processRecordsPipeline(mappedRaw, {
        sourceOrigin: 'Uploaded CSV Dataset',
        isSynthetic: true,
        isVerifiedOperational: false,
        existingEvents: state.events,
        thresholds: state.settings.riskThresholds,
        weights: state.settings.riskWeights,
      });

      const summary: DatasetImportSummary = {
        id: `imp-${Date.now()}`,
        fileName,
        fileSizeBytes: fileSize,
        importedAt: new Date().toISOString(),
        totalRows: processed.stats.totalInput,
        floodRows: processed.stats.floodAccepted,
        filteredOutNonFlood: processed.stats.filteredOutNonFlood,
        invalidRows: processed.stats.invalidRows,
        duplicateRows: processed.stats.duplicateRows,
        excludedRecords: processed.excludedRecords,
        columnMapping: mapping,
        status:
          processed.stats.floodAccepted > 0
            ? processed.excludedRecords.length > 0
              ? 'Partial'
              : 'Success'
            : 'Failed',
      };

      importProcessedDataset(processed.normalizedEvents, summary);
      setLastPreviewResult({
        acceptedCount: processed.stats.floodAccepted,
        filteredOutNonFlood: processed.stats.filteredOutNonFlood,
        invalidRows: processed.stats.invalidRows,
        duplicateRows: processed.stats.duplicateRows,
        excludedRecords: processed.excludedRecords,
      });

      pushToast({
        type: processed.stats.floodAccepted > 0 ? 'success' : 'warning',
        title: 'Dataset processed',
        description: `Imported ${processed.stats.floodAccepted} flood events; excluded ${processed.excludedRecords.length} non-flood, duplicate, or incomplete rows.`,
      });
    } finally {
      setImporting(false);
    }
  };

  const filteredPreviewRows = useMemo(() => {
    const q = previewSearch.trim().toLowerCase();
    if (!q) return rawRows;
    return rawRows.filter((row) =>
      Object.values(row).some((val) =>
        (val ?? '').toString().toLowerCase().includes(q)
      )
    );
  }, [rawRows, previewSearch]);

  const latestImport = state.importSummaries[0] || null;

  return (
    <div>
      <PageHeader
        title="Dataset Management"
        description="Upload, inspect and filter flood-related datasets before they enter the AI processing pipeline."
        actions={
          <>
            <a
              href="/sample-kaggle-flood-dataset.csv"
              download
              className="inline-flex items-center gap-1.5 rounded border border-[#DCE4EC] bg-white px-3 py-1.5 text-xs font-medium text-[#182536] hover:bg-[#F3F5F8]"
            >
              <Download className="h-3.5 w-3.5 text-[#526174]" />
              Sample CSV
            </a>
            <button
              type="button"
              onClick={loadSampleCSV}
              className="inline-flex items-center gap-1.5 rounded border border-[#DCE4EC] bg-[#EAF2F9] px-3 py-1.5 text-xs font-medium text-[#2878B9] hover:bg-[#DCEBFA]"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Load Sample Dataset
            </button>
            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 rounded border border-[#DCE4EC] bg-white px-3 py-1.5 text-xs font-medium text-[#526174] hover:text-[#182536]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Demo Data
            </button>
          </>
        }
      />

      <div className="space-y-5">
        {/* Compact File Upload Workspace Bar */}
        <section
          aria-labelledby="sec-upload"
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            const f = e.dataTransfer.files?.[0];
            if (f) void handleFile(f);
          }}
          className={`rounded-md border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
            dragActive
              ? 'border-[#2878B9] bg-[#EAF2F9]'
              : 'border-[#DCE4EC] bg-white'
          }`}
        >
          <div className="space-y-0.5">
            <h2 id="sec-upload" className="text-[14px] font-semibold text-[#182536]">
              File upload
            </h2>
            <p className="text-xs text-[#526174]">
              {fileName
                ? `Selected file: ${fileName} (${(fileSize / 1024).toFixed(2)} KB · ${rawRows.length} rows · ${headers.length} columns)`
                : 'Select or drop a UTF-8 .csv disaster dataset (e.g. Kaggle flood CSV).'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleFile(f);
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded bg-[#2878B9] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1F649B]"
            >
              <UploadCloud className="h-3.5 w-3.5" />
              Choose CSV File
            </button>
          </div>
        </section>

        {parseErrors.length > 0 && (
          <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <div className="font-semibold flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-amber-700" />
              CSV parsing warnings ({parseErrors.length})
            </div>
            <ul className="list-disc pl-5 mt-1 space-y-0.5">
              {parseErrors.slice(0, 4).map((e, i) => (
                <li key={i}>{e}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Dataset Information & Validation Counts Bar */}
        <section
          aria-label="Dataset summary"
          className="rounded-md border border-[#DCE4EC] bg-white grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#DCE4EC] tabular-nums"
        >
          <div className="px-4 py-3">
            <div className="text-[11px] text-[#526174]">Total rows</div>
            <div className="text-lg font-semibold text-[#182536]">
              {rawRows.length || latestImport?.totalRows || state.events.length}
            </div>
          </div>
          <div className="px-4 py-3">
            <div className="text-[11px] text-[#526174]">Flood-related</div>
            <div className="text-lg font-semibold text-emerald-700">
              {lastPreviewResult?.acceptedCount ??
                latestImport?.floodRows ??
                state.events.length}
            </div>
          </div>
          <div className="px-4 py-3">
            <div className="text-[11px] text-[#526174]">Non-flood filtered</div>
            <div className="text-lg font-semibold text-amber-700">
              {lastPreviewResult?.filteredOutNonFlood ??
                latestImport?.filteredOutNonFlood ??
                0}
            </div>
          </div>
          <div className="px-4 py-3">
            <div className="text-[11px] text-[#526174]">Invalid / incomplete</div>
            <div className="text-lg font-semibold text-red-700">
              {lastPreviewResult?.invalidRows ?? latestImport?.invalidRows ?? 0}
            </div>
          </div>
          <div className="px-4 py-3">
            <div className="text-[11px] text-[#526174]">Duplicates</div>
            <div className="text-lg font-semibold text-orange-700">
              {lastPreviewResult?.duplicateRows ??
                latestImport?.duplicateRows ??
                0}
            </div>
          </div>
        </section>

        {/* Column Mapping & Wide Data Preview */}
        {rawRows.length > 0 && (
          <>
            <section
              aria-labelledby="sec-mapping"
              className="rounded-md border border-[#DCE4EC] bg-white p-4 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE4EC] pb-3">
                <div>
                  <h2
                    id="sec-mapping"
                    className="text-[15px] font-semibold text-[#182536]"
                  >
                    Column mapping
                  </h2>
                  <p className="text-xs text-[#526174]">
                    Match detected CSV column headers to FloodShield AI&apos;s schema before running flood filtering.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={importing}
                  onClick={runFilterAndImport}
                  className="inline-flex items-center gap-1.5 rounded bg-[#2878B9] px-4 py-2 text-xs font-medium text-white hover:bg-[#1F649B] disabled:opacity-50"
                >
                  <Filter className="h-3.5 w-3.5" />
                  {importing
                    ? 'Processing...'
                    : 'Run flood filter & import'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {SCHEMA_FIELDS.map((field) => (
                  <div
                    key={field.key}
                    className="flex items-center justify-between gap-2 rounded border border-[#DCE4EC] bg-[#F3F5F8]/60 px-2.5 py-1.5"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#182536] truncate">
                        {field.label}
                      </div>
                      {field.requiredHint && (
                        <div className="text-[10px] text-[#2878B9]">
                          {field.requiredHint}
                        </div>
                      )}
                    </div>
                    <select
                      aria-label={`Map ${field.label}`}
                      value={mapping[field.key]}
                      onChange={(e) =>
                        setMapping((prev) => ({
                          ...prev,
                          [field.key]: e.target.value,
                        }))
                      }
                      className="w-40 rounded border border-[#DCE4EC] bg-white px-2 py-1 text-xs text-[#182536]"
                    >
                      <option value="">Unmapped</option>
                      {headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </section>

            {/* Wide Data Preview Table */}
            <section
              aria-labelledby="sec-preview"
              className="rounded-md border border-[#DCE4EC] bg-white overflow-hidden"
            >
              <div className="px-4 py-3 border-b border-[#DCE4EC] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2
                    id="sec-preview"
                    className="text-[15px] font-semibold text-[#182536]"
                  >
                    Data preview ({filteredPreviewRows.length} rows)
                  </h2>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="h-3.5 w-3.5 text-[#526174] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={previewSearch}
                    onChange={(e) => setPreviewSearch(e.target.value)}
                    placeholder="Filter preview rows..."
                    className="w-full rounded border border-[#DCE4EC] bg-white pl-8 pr-3 py-1.5 text-xs"
                  />
                </div>
              </div>

              <div className="overflow-auto max-h-72">
                <table className="w-full text-left border-collapse text-[12px]">
                  <thead className="sticky top-0 bg-[#F3F5F8]">
                    <tr className="border-b border-[#DCE4EC] text-[#526174]">
                      {headers.map((h) => (
                        <th key={h} className="py-2 px-3 font-medium whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE4EC]">
                    {filteredPreviewRows.slice(0, 50).map((row, idx) => (
                      <tr key={idx} className="hover:bg-[#F3F5F8]/60">
                        {headers.map((h) => (
                          <td
                            key={h}
                            className="py-2 px-3 text-[#182536] max-w-[200px] truncate"
                          >
                            {row[h] || '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {/* Flood Filtering & Validation Results */}
        <section
          aria-labelledby="sec-results"
          className="rounded-md border border-[#DCE4EC] bg-white overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-[#DCE4EC] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                id="sec-results"
                className="text-[15px] font-semibold text-[#182536]"
              >
                Processing &amp; flood-filtering results
              </h2>
              <p className="text-[12px] text-[#526174]">
                Excluded rows are logged with explicit reasons; nothing is discarded silently.
              </p>
            </div>
            <span className="text-xs text-[#526174] tabular-nums">
              Active events: <strong className="text-[#182536]">{state.events.length}</strong>
            </span>
          </div>

          {lastPreviewResult ? (
            <div className="p-4 space-y-3">
              <div className="rounded border border-[#DCE4EC] bg-[#EAF3F1] px-3 py-2 text-xs text-[#182536]">
                Processed dataset: accepted{' '}
                <strong>{lastPreviewResult.acceptedCount}</strong> flood record(s) and excluded{' '}
                <strong>{lastPreviewResult.excludedRecords.length}</strong> record(s).
              </div>

              {lastPreviewResult.excludedRecords.length > 0 && (
                <div className="overflow-x-auto border border-[#DCE4EC] rounded">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#DCE4EC] bg-[#F3F5F8] text-[#526174]">
                        <th className="py-2 px-3 font-medium">Row</th>
                        <th className="py-2 px-3 font-medium">Event ID</th>
                        <th className="py-2 px-3 font-medium">Type</th>
                        <th className="py-2 px-3 font-medium">Location</th>
                        <th className="py-2 px-3 font-medium">Reason</th>
                        <th className="py-2 px-3 font-medium">Detail</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DCE4EC]">
                      {lastPreviewResult.excludedRecords.map((ex, i) => (
                        <tr key={i}>
                          <td className="py-2 px-3 tabular-nums text-[#526174]">
                            {ex.rowIndex}
                          </td>
                          <td className="py-2 px-3 font-mono text-[#182536]">
                            {ex.eventId}
                          </td>
                          <td className="py-2 px-3 text-[#182536]">
                            {ex.disasterType}
                          </td>
                          <td className="py-2 px-3 text-[#182536]">
                            {ex.location}
                          </td>
                          <td className="py-2 px-3 font-medium text-amber-800">
                            {ex.reason}
                          </td>
                          <td className="py-2 px-3 text-[#526174]">{ex.detail}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : state.importSummaries.length === 0 ? (
            <div className="p-6 text-xs text-[#526174]">
              No CSV dataset has been imported yet. Use{' '}
              <button
                type="button"
                onClick={loadSampleCSV}
                className="font-medium text-[#2878B9] underline"
              >
                Load Sample Dataset
              </button>{' '}
              above to inspect column mapping, flood filtering, and exclusion logs.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#DCE4EC] bg-[#F3F5F8] text-[#526174]">
                    <th className="py-2 px-4 font-medium">File</th>
                    <th className="py-2 px-3 font-medium">Imported</th>
                    <th className="py-2 px-3 font-medium">Total</th>
                    <th className="py-2 px-3 font-medium">Accepted</th>
                    <th className="py-2 px-3 font-medium">Excluded</th>
                    <th className="py-2 px-4 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE4EC] tabular-nums">
                  {state.importSummaries.map((imp) => (
                    <tr key={imp.id}>
                      <td className="py-2.5 px-4 font-medium text-[#182536]">
                        {imp.fileName}
                      </td>
                      <td className="py-2.5 px-3 text-[#526174]">
                        {formatDateTime(imp.importedAt)}
                      </td>
                      <td className="py-2.5 px-3 text-[#182536]">
                        {imp.totalRows}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-emerald-700">
                        {imp.floodRows}
                      </td>
                      <td className="py-2.5 px-3 text-[#526174]">
                        {imp.excludedRecords.length} ({imp.filteredOutNonFlood}{' '}
                        non-flood, {imp.duplicateRows} dup, {imp.invalidRows}{' '}
                        invalid)
                      </td>
                      <td className="py-2.5 px-4 text-[#182536]">{imp.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset demonstration dataset?"
        description="This removes uploaded CSV imports and restores the initial 18 demonstration records."
        confirmLabel="Reset Demo Data"
        onConfirm={() => {
          setResetConfirmOpen(false);
          setRawRows([]);
          setHeaders([]);
          setFileName('');
          setLastPreviewResult(null);
          resetAllDemoData();
        }}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </div>
  );
}

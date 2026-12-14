'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  Eye,
  Search,
  UploadCloud,
  X,
  ArrowUpDown,
  Columns,
} from 'lucide-react';
import { RawDatasetMetadata, RawNewsRecord } from '@/types/data-prep';
import { RAW_NEWS_COLUMNS } from '@/lib/data-prep/raw-data-loader';

interface Stage1RawDataProps {
  records: RawNewsRecord[];
  metadata: RawDatasetMetadata | null;
  loading: boolean;
  onImportSuppliedDatasets: () => void;
  onUploadCustomRawCSV: (file: File) => void;
  onProceedToQuality: () => void;
}

type SortKey = keyof RawNewsRecord;

export function Stage1RawData({
  records,
  metadata,
  loading,
  onImportSuppliedDatasets,
  onUploadCustomRawCSV,
  onProceedToQuality,
}: Stage1RawDataProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showTable, setShowTable] = useState(true);
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [sortKey, setSortKey] = useState<SortKey>('rowIndex');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);
  const [visibleCols, setVisibleCols] = useState<string[]>([
    ...RAW_NEWS_COLUMNS,
  ]);
  const [showColMenu, setShowColMenu] = useState(false);
  const [inspectRow, setInspectRow] = useState<RawNewsRecord | null>(null);

  const pageSize = 15;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = records.filter((r) => {
      if (sourceFilter !== 'ALL' && r.source !== sourceFilter) return false;
      if (categoryFilter !== 'ALL' && r.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q) ||
        r.location.toLowerCase().includes(q) ||
        r.disaster_type.toLowerCase().includes(q) ||
        r.source.toLowerCase().includes(q)
      );
    });

    return list.slice().sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortAsc ? av - bv : bv - av;
      }
      const sa = String(av ?? '');
      const sb = String(bv ?? '');
      return sortAsc ? sa.localeCompare(sb) : sb.localeCompare(sa);
    });
  }, [records, search, sourceFilter, categoryFilter, sortKey, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const toggleSort = (col: SortKey) => {
    if (sortKey === col) {
      setSortAsc((v) => !v);
    } else {
      setSortKey(col);
      setSortAsc(true);
    }
  };

  const toggleCol = (col: string) => {
    setVisibleCols((prev) =>
      prev.includes(col) ? prev.filter((c) => c !== col) : [...prev, col]
    );
  };

  const missingSummaryCount = records.filter((r) => !r.summary.trim()).length;
  const missingLocationCount = records.filter((r) => !r.location.trim()).length;
  const missingDisasterCount = records.filter(
    (r) => !r.disaster_type.trim()
  ).length;
  const disasterCategoryCount = records.filter(
    (r) => r.category.trim() === 'Disaster'
  ).length;

  return (
    <div className="space-y-5">
      {/* Stage Header */}
      <div className="rounded-md border border-[#DCE4EC] bg-white p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-[17px] font-semibold text-[#182536]">
              01. Raw Data Ingestion
            </h2>
            <p className="text-[13px] text-[#526174] mt-0.5">
              Import and inspect the original news records collected from configured news sources.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={loading}
              onClick={onImportSuppliedDatasets}
              className="inline-flex items-center gap-1.5 rounded bg-[#2878B9] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1F649B] disabled:opacity-50"
            >
              <UploadCloud className="h-3.5 w-3.5" />
              {loading ? 'Importing...' : 'Import Raw Dataset (news.csv)'}
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onUploadCustomRawCSV(f);
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded border border-[#DCE4EC] bg-white px-3 py-2 text-xs font-medium text-[#182536] hover:bg-[#F3F5F8]"
            >
              Upload Custom CSV
            </button>

            <button
              type="button"
              disabled={records.length === 0}
              onClick={() => setShowTable((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded border border-[#DCE4EC] bg-white px-3 py-2 text-xs font-medium text-[#182536] hover:bg-[#F3F5F8] disabled:opacity-45"
            >
              <Eye className="h-3.5 w-3.5 text-[#526174]" />
              {showTable ? 'Hide Preview' : 'Preview Raw Data'}
            </button>

            <a
              href="/datasets/news.csv"
              download="news.csv"
              className="inline-flex items-center gap-1.5 rounded border border-[#DCE4EC] bg-white px-3 py-2 text-xs font-medium text-[#182536] hover:bg-[#F3F5F8]"
            >
              <Download className="h-3.5 w-3.5 text-[#526174]" />
              Download Original CSV
            </a>
          </div>
        </div>

        {/* Metadata Summary */}
        {metadata ? (
          <div className="space-y-3 pt-2 border-t border-[#DCE4EC]">
            <dl className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 text-xs tabular-nums">
              <div>
                <dt className="text-[#526174]">Dataset name</dt>
                <dd className="font-semibold text-[#182536] mt-0.5">
                  {metadata.datasetName}
                </dd>
              </div>
              <div>
                <dt className="text-[#526174]">File format</dt>
                <dd className="font-semibold text-[#182536] mt-0.5">
                  {metadata.fileFormat}
                </dd>
              </div>
              <div>
                <dt className="text-[#526174]">Total records</dt>
                <dd className="font-semibold text-[#182536] mt-0.5">
                  {metadata.totalRecords}
                </dd>
              </div>
              <div>
                <dt className="text-[#526174]">Columns</dt>
                <dd className="font-semibold text-[#182536] mt-0.5">
                  {metadata.columnCount}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[#526174]">Dataset date range</dt>
                <dd className="font-medium text-[#182536] mt-0.5">
                  {metadata.dateRange.earliest} → {metadata.dateRange.latest}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-[#DCE4EC] bg-[#F3F5F8] px-3.5 py-2.5 text-xs tabular-nums">
              <div className="flex flex-wrap items-center gap-4 text-[#182536]">
                <span>
                  Sources:{' '}
                  {metadata.sourceDistribution
                    .map((s) => `${s.source} (${s.count})`)
                    .join(' · ')}
                </span>
                <span className="text-[#DCE4EC]">|</span>
                <span>Disaster category: {disasterCategoryCount}</span>
                <span>Missing summary: {missingSummaryCount}</span>
                <span>Missing location: {missingLocationCount}</span>
                <span>Missing disaster_type: {missingDisasterCount}</span>
              </div>

              <button
                type="button"
                onClick={onProceedToQuality}
                className="font-medium text-[#2878B9] hover:underline shrink-0"
              >
                Proceed to 02. Data Quality →
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded border border-dashed border-[#DCE4EC] bg-[#F3F5F8] p-6 text-center text-xs text-[#526174]">
            Click <strong>Import Raw Dataset (news.csv)</strong> above to ingest the 115 raw news records and inspect the supplied reference snapshot.
          </div>
        )}
      </div>

      {/* Raw Data Preview Table */}
      {records.length > 0 && showTable && (
        <div className="rounded-md border border-[#DCE4EC] bg-white overflow-hidden">
          <div className="px-4 py-3 border-b border-[#DCE4EC] flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
              <div className="relative flex-1 max-w-xs">
                <Search className="h-3.5 w-3.5 text-[#526174] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search title, summary, location..."
                  className="w-full rounded border border-[#DCE4EC] pl-8 pr-3 py-1.5 text-xs"
                />
              </div>

              <select
                aria-label="Filter raw data by source"
                value={sourceFilter}
                onChange={(e) => {
                  setSourceFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded border border-[#DCE4EC] bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="ALL">All sources</option>
                {metadata?.sourceDistribution.map((s) => (
                  <option key={s.source} value={s.source}>
                    {s.source} ({s.count})
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter raw data by category"
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded border border-[#DCE4EC] bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="ALL">All categories</option>
                {metadata?.categoryDistribution.map((c) => (
                  <option key={c.category} value={c.category}>
                    {c.category} ({c.count})
                  </option>
                ))}
              </select>
            </div>

            {/* Column Visibility Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowColMenu((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded border border-[#DCE4EC] bg-white px-2.5 py-1.5 text-xs font-medium text-[#182536] hover:bg-[#F3F5F8]"
              >
                <Columns className="h-3.5 w-3.5 text-[#526174]" />
                Columns ({visibleCols.length}/{RAW_NEWS_COLUMNS.length})
              </button>

              {showColMenu && (
                <div className="absolute right-0 mt-1 z-20 w-52 rounded border border-[#DCE4EC] bg-white p-2 shadow-md space-y-1 text-xs">
                  {RAW_NEWS_COLUMNS.map((col) => (
                    <label
                      key={col}
                      className="flex items-center gap-2 px-2 py-1 rounded hover:bg-[#F3F5F8] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={visibleCols.includes(col)}
                        onChange={() => toggleCol(col)}
                      />
                      <span className="font-mono text-[11px]">{col}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#DCE4EC] bg-[#F3F5F8] text-[#526174]">
                  <th className="py-2 px-3 font-medium">#</th>
                  {RAW_NEWS_COLUMNS.filter((c) => visibleCols.includes(c)).map(
                    (col) => (
                      <th key={col} className="py-2 px-3 font-medium whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => toggleSort(col)}
                          className="inline-flex items-center gap-1 hover:text-[#182536]"
                        >
                          <span>{col}</span>
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE4EC]">
                {pageRows.map((row) => (
                  <tr
                    key={row.rowIndex}
                    onClick={() => setInspectRow(row)}
                    className="cursor-pointer hover:bg-[#EAF2F9]/45"
                  >
                    <td className="py-2 px-3 text-[#526174] tabular-nums">
                      {row.rowIndex}
                    </td>
                    {RAW_NEWS_COLUMNS.filter((c) => visibleCols.includes(c)).map(
                      (col) => {
                        const val = row[col];
                        const isEmpty = !val.trim();
                        return (
                          <td
                            key={col}
                            className={`py-2 px-3 max-w-[220px] truncate ${
                              isEmpty ? 'text-amber-700 italic' : 'text-[#182536]'
                            }`}
                          >
                            {isEmpty ? '(missing)' : val}
                          </td>
                        );
                      }
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-4 py-2.5 border-t border-[#DCE4EC] bg-[#F3F5F8] flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
            <span className="text-[#526174]">
              Showing {(safePage - 1) * pageSize + 1}–
              {Math.min(safePage * pageSize, filtered.length)} of {filtered.length}{' '}
              records (click any row to inspect)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded border border-[#DCE4EC] bg-white px-2.5 py-1 text-xs disabled:opacity-40"
              >
                Previous
              </button>
              <span className="px-2 text-[#182536]">
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded border border-[#DCE4EC] bg-white px-2.5 py-1 text-xs disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Row Details Modal */}
      {inspectRow && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14243A]/60 p-4"
          onClick={() => setInspectRow(null)}
        >
          <div
            className="w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-md border border-[#DCE4EC] bg-white p-5 space-y-3 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#DCE4EC] pb-2.5">
              <div>
                <div className="text-xs font-mono text-[#526174]">
                  Raw Row #{inspectRow.rowIndex} · {inspectRow.source}
                </div>
                <h3 className="text-sm font-semibold text-[#182536] mt-0.5">
                  {inspectRow.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectRow(null)}
                className="p-1 rounded text-[#526174] hover:bg-[#F3F5F8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <dl className="divide-y divide-[#DCE4EC] text-xs">
              {RAW_NEWS_COLUMNS.map((col) => (
                <div key={col} className="py-2 grid grid-cols-3 gap-2">
                  <dt className="font-mono text-[#526174]">{col}</dt>
                  <dd className="col-span-2 text-[#182536] break-words">
                    {inspectRow[col].trim() || (
                      <span className="text-amber-700 italic">(empty / missing)</span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}

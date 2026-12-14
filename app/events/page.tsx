'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  Bot,
  BellRing,
  AlertTriangle,
  ExternalLink,
  X,
  UploadCloud,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useSimulation } from '@/components/shared/SimulationProvider';
import { SeverityBadge, SimulationTag } from '@/components/shared/Badges';
import { PageHeader } from '@/components/shared/PageHeader';
import { FloodMap } from '@/components/maps/FloodMap';
import { EventStatus, NormalizedFloodEvent, SeverityLevel } from '@/types/event';
import { formatDate, formatDateTime } from '@/lib/utils/date';

export default function FloodEventsPage() {
  const { state, setSelectedEventId, updateEventStatus } = useSimulation();

  const [search, setSearch] = useState('');
  const [countryFilter, setCountryFilter] = useState('ALL');
  const [stateFilter, setStateFilter] = useState('ALL');
  const [districtFilter, setDistrictFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState<'ALL' | SeverityLevel>('ALL');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showMap, setShowMap] = useState(true);
  const [detailEvent, setDetailEvent] = useState<NormalizedFloodEvent | null>(
    null
  );

  const uniqueCountries = useMemo(
    () => Array.from(new Set(state.events.map((e) => e.country))).sort(),
    [state.events]
  );

  const uniqueStates = useMemo(() => {
    const base =
      countryFilter === 'ALL'
        ? state.events
        : state.events.filter((e) => e.country === countryFilter);
    return Array.from(new Set(base.map((e) => e.state))).sort();
  }, [state.events, countryFilter]);

  const uniqueDistricts = useMemo(() => {
    const base = state.events.filter((e) => {
      if (countryFilter !== 'ALL' && e.country !== countryFilter) return false;
      if (stateFilter !== 'ALL' && e.state !== stateFilter) return false;
      return true;
    });
    return Array.from(new Set(base.map((e) => e.district))).sort();
  }, [state.events, countryFilter, stateFilter]);

  const uniqueSources = useMemo(
    () => Array.from(new Set(state.events.map((e) => e.sourceName))).sort(),
    [state.events]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.events.filter((ev) => {
      if (countryFilter !== 'ALL' && ev.country !== countryFilter) return false;
      if (stateFilter !== 'ALL' && ev.state !== stateFilter) return false;
      if (districtFilter !== 'ALL' && ev.district !== districtFilter) return false;
      if (severityFilter !== 'ALL' && ev.severity !== severityFilter) return false;
      if (sourceFilter !== 'ALL' && ev.sourceName !== sourceFilter) return false;

      const evDay = ev.eventDate.slice(0, 10);
      if (dateFrom && evDay < dateFrom) return false;
      if (dateTo && evDay > dateTo) return false;

      if (!q) return true;
      return (
        ev.location.toLowerCase().includes(q) ||
        ev.district.toLowerCase().includes(q) ||
        ev.state.toLowerCase().includes(q) ||
        ev.country.toLowerCase().includes(q) ||
        ev.eventId.toLowerCase().includes(q) ||
        ev.description.toLowerCase().includes(q)
      );
    });
  }, [
    state.events,
    search,
    countryFilter,
    stateFilter,
    districtFilter,
    severityFilter,
    sourceFilter,
    dateFrom,
    dateTo,
  ]);

  const clearFilters = () => {
    setSearch('');
    setCountryFilter('ALL');
    setStateFilter('ALL');
    setDistrictFilter('ALL');
    setSeverityFilter('ALL');
    setSourceFilter('ALL');
    setDateFrom('');
    setDateTo('');
  };

  const highSevereCount = filtered.filter(
    (e) => e.severity === 'High' || e.severity === 'Severe'
  ).length;
  const moderateCount = filtered.filter((e) => e.severity === 'Moderate').length;
  const lowCount = filtered.filter((e) => e.severity === 'Low').length;

  const activeDetail = detailEvent
    ? state.events.find((e) => e.id === detailEvent.id) || detailEvent
    : null;

  return (
    <div>
      <PageHeader
        title="Flood Events"
        description="Explore and filter flood-related events identified from the uploaded dataset and demonstration data sources."
        badge={<SimulationTag label="Simulated Records" />}
        actions={
          <Link
            href="/dataset"
            className="inline-flex items-center gap-1.5 rounded border border-[#DCE4EC] bg-white px-3 py-1.5 text-xs font-medium text-[#182536] hover:bg-[#F3F5F8] transition-colors"
          >
            <UploadCloud className="h-3.5 w-3.5 text-[#2878B9]" />
            Import CSV
          </Link>
        }
      />

      <div className="space-y-4">
        {/* Compact Event Summary + Filter Bar */}
        <section
          aria-label="Event summary and filters"
          className="rounded-md border border-[#DCE4EC] bg-white p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE4EC] pb-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-4 tabular-nums">
              <span className="text-[#526174]">
                Showing <strong className="text-[#182536]">{filtered.length}</strong> of{' '}
                {state.events.length} events
              </span>
              <span className="text-[#DCE4EC]">|</span>
              <span className="text-red-700 font-medium">
                High/Severe: {highSevereCount}
              </span>
              <span className="text-amber-700 font-medium">
                Moderate: {moderateCount}
              </span>
              <span className="text-emerald-700 font-medium">
                Low: {lowCount}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowMap((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#2878B9] hover:underline"
              >
                {showMap ? (
                  <>
                    Hide map <ChevronUp className="h-3.5 w-3.5" />
                  </>
                ) : (
                  <>
                    Show map <ChevronDown className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs text-[#526174] hover:text-[#182536] underline"
              >
                Reset filters
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="relative sm:col-span-2">
              <label htmlFor="event-search" className="sr-only">
                Search flood events
              </label>
              <Search className="h-3.5 w-3.5 text-[#526174] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="event-search"
                type="text"
                placeholder="Search location, district, state, description, ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded border border-[#DCE4EC] bg-white pl-8 pr-3 py-1.5 text-[13px] text-[#182536] focus:border-[#2878B9] focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by country"
              value={countryFilter}
              onChange={(e) => {
                setCountryFilter(e.target.value);
                setStateFilter('ALL');
                setDistrictFilter('ALL');
              }}
              className="rounded border border-[#DCE4EC] bg-white px-2.5 py-1.5 text-[13px] text-[#182536]"
            >
              <option value="ALL">All countries ({uniqueCountries.length})</option>
              {uniqueCountries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by state"
              value={stateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                setDistrictFilter('ALL');
              }}
              className="rounded border border-[#DCE4EC] bg-white px-2.5 py-1.5 text-[13px] text-[#182536]"
            >
              <option value="ALL">All states ({uniqueStates.length})</option>
              {uniqueStates.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by district"
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              className="rounded border border-[#DCE4EC] bg-white px-2.5 py-1.5 text-[13px] text-[#182536]"
            >
              <option value="ALL">
                All districts ({uniqueDistricts.length})
              </option>
              {uniqueDistricts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by severity"
              value={severityFilter}
              onChange={(e) =>
                setSeverityFilter(e.target.value as 'ALL' | SeverityLevel)
              }
              className="rounded border border-[#DCE4EC] bg-white px-2.5 py-1.5 text-[13px] text-[#182536]"
            >
              <option value="ALL">All severities</option>
              <option value="Severe">Severe</option>
              <option value="High">High</option>
              <option value="Moderate">Moderate</option>
              <option value="Low">Low</option>
            </select>

            <select
              aria-label="Filter by source"
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="rounded border border-[#DCE4EC] bg-white px-2.5 py-1.5 text-[13px] text-[#182536]"
            >
              <option value="ALL">All sources</option>
              {uniqueSources.map((src) => (
                <option key={src} value={src}>
                  {src}
                </option>
              ))}
            </select>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                aria-label="Date from"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="rounded border border-[#DCE4EC] bg-white px-2 py-1.5 text-xs text-[#182536]"
              />
              <input
                type="date"
                aria-label="Date to"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="rounded border border-[#DCE4EC] bg-white px-2 py-1.5 text-xs text-[#182536]"
              />
            </div>
          </div>
        </section>

        {/* Collapsible Map View */}
        {showMap && (
          <section className="rounded-md border border-[#DCE4EC] bg-white p-4">
            <FloodMap
              events={filtered}
              selectedEventId={state.selectedEventId}
              onSelectEvent={(ev) => {
                setSelectedEventId(ev.id);
                setDetailEvent(ev);
              }}
              heightClass="h-[320px]"
            />
          </section>
        )}

        {/* Restrained Data Table */}
        <section className="rounded-md border border-[#DCE4EC] bg-white overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <div className="text-sm font-medium text-[#182536]">
                No flood records found. Upload a CSV file or load the demonstration dataset.
              </div>
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-medium text-[#2878B9] hover:underline"
              >
                Clear active filters
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="border-b border-[#DCE4EC] bg-[#F3F5F8] text-[#526174] text-[12px]">
                    <th className="py-2.5 px-4 font-medium">Event &amp; Location</th>
                    <th className="py-2.5 px-3 font-medium">Date</th>
                    <th className="py-2.5 px-3 font-medium">Description</th>
                    <th className="py-2.5 px-3 font-medium">Severity &amp; Score</th>
                    <th className="py-2.5 px-3 font-medium">Rainfall</th>
                    <th className="py-2.5 px-3 font-medium">River Level</th>
                    <th className="py-2.5 px-3 font-medium">Source &amp; Updated</th>
                    <th className="py-2.5 px-4 font-medium text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE4EC]">
                  {filtered.map((ev) => (
                    <tr
                      key={ev.id}
                      className={`transition-colors ${
                        state.selectedEventId === ev.id
                          ? 'bg-[#EAF2F9]/60'
                          : 'hover:bg-[#F3F5F8]/70'
                      }`}
                    >
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#182536]">
                          {ev.location}
                        </div>
                        <div className="text-[12px] text-[#526174]">
                          {ev.district}, {ev.state}, {ev.country}
                        </div>
                        <div className="text-[11px] font-mono text-[#526174]/80">
                          {ev.eventId} · {ev.disasterType}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-[#526174] tabular-nums whitespace-nowrap">
                        {formatDate(ev.eventDate)}
                      </td>
                      <td className="py-3 px-3 text-[#526174] max-w-xs">
                        <p className="line-clamp-2 text-[12px] leading-snug">
                          {ev.description}
                        </p>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap tabular-nums">
                        <SeverityBadge severity={ev.severity} />
                        <div className="text-[12px] text-[#182536] mt-1 font-medium">
                          {ev.riskScore}/100
                        </div>
                      </td>
                      <td className="py-3 px-3 text-[#182536] tabular-nums whitespace-nowrap">
                        {ev.rainfallMm !== null ? `${ev.rainfallMm} mm` : '—'}
                      </td>
                      <td className="py-3 px-3 text-[#182536] tabular-nums whitespace-nowrap">
                        {ev.riverLevelM !== null ? `${ev.riverLevelM} m` : '—'}
                      </td>
                      <td className="py-3 px-3 text-[#526174] max-w-[170px]">
                        <div className="truncate text-[12px] text-[#182536]">
                          {ev.sourceName}
                        </div>
                        <div className="text-[11px] tabular-nums">
                          {formatDateTime(ev.lastUpdated)}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedEventId(ev.id);
                            setDetailEvent(ev);
                          }}
                          className="rounded border border-[#DCE4EC] bg-white px-2.5 py-1 text-xs font-medium text-[#2878B9] hover:bg-[#EAF2F9]"
                        >
                          View details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Event Details Modal */}
      {activeDetail && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-detail-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14243A]/60 p-4"
          onClick={() => setDetailEvent(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-md border border-[#DCE4EC] bg-white p-6 shadow-lg space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#DCE4EC] pb-3">
              <div>
                <div className="text-xs font-mono text-[#526174]">
                  {activeDetail.eventId} · {activeDetail.disasterType} · Simulated record
                </div>
                <h2
                  id="event-detail-title"
                  className="text-lg font-semibold text-[#182536] mt-0.5"
                >
                  {activeDetail.location}
                </h2>
                <p className="text-xs text-[#526174]">
                  {activeDetail.district}, {activeDetail.state}, {activeDetail.country}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <SeverityBadge severity={activeDetail.severity} size="md" />
                <button
                  type="button"
                  onClick={() => setDetailEvent(null)}
                  className="p-1.5 rounded text-[#526174] hover:bg-[#F3F5F8]"
                  aria-label="Close event details"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {activeDetail.estimatedFromIncompleteData && (
              <div className="rounded border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  Score estimated from incomplete data. Missing:{' '}
                  {activeDetail.missingFields.join(', ')}.
                </div>
              </div>
            )}

            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 border border-[#DCE4EC] rounded p-3 text-xs tabular-nums">
              <div>
                <dt className="text-[#526174]">Rainfall</dt>
                <dd className="font-semibold text-[#182536] mt-0.5">
                  {activeDetail.rainfallMm !== null
                    ? `${activeDetail.rainfallMm} mm`
                    : 'Not reported'}
                </dd>
              </div>
              <div>
                <dt className="text-[#526174]">River level</dt>
                <dd className="font-semibold text-[#182536] mt-0.5">
                  {activeDetail.riverLevelM !== null
                    ? `${activeDetail.riverLevelM} m`
                    : 'Not reported'}
                </dd>
              </div>
              <div>
                <dt className="text-[#526174]">Affected population</dt>
                <dd className="font-semibold text-[#182536] mt-0.5">
                  {activeDetail.affectedPopulation !== null
                    ? activeDetail.affectedPopulation.toLocaleString()
                    : 'Not reported'}
                </dd>
              </div>
              <div>
                <dt className="text-[#526174]">Risk score</dt>
                <dd className="font-semibold text-[#2878B9] mt-0.5">
                  {activeDetail.riskScore} / 100
                </dd>
              </div>
            </dl>

            <p className="text-[13px] text-[#182536] leading-relaxed">
              {activeDetail.description}
            </p>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#182536]">
                Risk score factors
              </div>
              <div className="divide-y divide-[#DCE4EC] border border-[#DCE4EC] rounded text-xs">
                {activeDetail.scoreBreakdown.map((item) => (
                  <div
                    key={item.factor}
                    className="p-2.5 flex items-start justify-between gap-4"
                  >
                    <div>
                      <div className="font-medium text-[#182536]">
                        {item.factor}
                      </div>
                      <div className="text-[11px] text-[#526174]">
                        {item.detail}
                      </div>
                    </div>
                    <span className="font-semibold text-[#182536] tabular-nums shrink-0">
                      {item.points}/{item.maxPoints}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-medium text-[#526174] mb-1">
                  Simulated event status
                </label>
                <select
                  value={activeDetail.status}
                  onChange={(e) =>
                    updateEventStatus(
                      activeDetail.id,
                      e.target.value as EventStatus
                    )
                  }
                  className="w-full rounded border border-[#DCE4EC] bg-white px-2.5 py-1.5 text-xs text-[#182536]"
                >
                  <option value="Simulated Active">Simulated Active</option>
                  <option value="Monitoring (Simulated)">
                    Monitoring (Simulated)
                  </option>
                  <option value="Alert Generated (Simulated)">
                    Alert Generated (Simulated)
                  </option>
                  <option value="Resolved (Simulated)">
                    Resolved (Simulated)
                  </option>
                </select>
              </div>

              <div>
                <div className="text-[11px] font-medium text-[#526174] mb-1">
                  Data source
                </div>
                <div className="text-[#182536] truncate">
                  {activeDetail.sourceName}
                </div>
                {activeDetail.sourceUrl && (
                  <a
                    href={activeDetail.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#2878B9] hover:underline text-[11px]"
                  >
                    Reference link <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[#DCE4EC]">
              <Link
                href="/agent"
                onClick={() => {
                  setSelectedEventId(activeDetail.id);
                  setDetailEvent(null);
                }}
                className="inline-flex items-center gap-1.5 rounded border border-[#DCE4EC] bg-white px-3 py-1.5 text-xs font-medium text-[#182536] hover:bg-[#F3F5F8]"
              >
                <Bot className="h-3.5 w-3.5 text-[#2878B9]" />
                Run AI Agent
              </Link>
              <Link
                href="/alerts"
                onClick={() => {
                  setSelectedEventId(activeDetail.id);
                  setDetailEvent(null);
                }}
                className="inline-flex items-center gap-1.5 rounded bg-[#2878B9] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1F649B]"
              >
                <BellRing className="h-3.5 w-3.5" />
                Generate Alert
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

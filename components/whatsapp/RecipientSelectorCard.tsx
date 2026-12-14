'use client';

import React, { useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import { SimulatedSubscriber } from '@/types/subscriber';
import { AlertLanguage } from '@/types/alert';

interface RecipientSelectorCardProps {
  subscribers: SimulatedSubscriber[];
  selectedRecipientIds: string[];
  onToggleRecipient: (id: string) => void;
  onSelectAllEligible: (ids: string[]) => void;
  onClearSelection: () => void;
  onToggleSubscriptionStatus: (id: string) => void;
}

const LANGUAGE_BADGE_MAP: Record<AlertLanguage, string> = {
  en: 'EN',
  hi: 'HI',
  mr: 'MR',
};

export function RecipientSelectorCard({
  subscribers,
  selectedRecipientIds,
  onToggleRecipient,
  onSelectAllEligible,
  onClearSelection,
  onToggleSubscriptionStatus,
}: RecipientSelectorCardProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [districtFilter, setDistrictFilter] = useState('ALL');
  const [languageFilter, setLanguageFilter] = useState<'ALL' | AlertLanguage>('ALL');

  const uniqueDistricts = useMemo(
    () => Array.from(new Set(subscribers.map((s) => s.district))).sort(),
    [subscribers]
  );

  const filteredSubscribers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return subscribers.filter((sub) => {
      if (districtFilter !== 'ALL' && sub.district !== districtFilter) {
        return false;
      }
      if (
        languageFilter !== 'ALL' &&
        sub.preferredLanguage !== languageFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        sub.name.toLowerCase().includes(q) ||
        sub.location.toLowerCase().includes(q) ||
        sub.district.toLowerCase().includes(q) ||
        sub.state.toLowerCase().includes(q)
      );
    });
  }, [subscribers, searchQuery, districtFilter, languageFilter]);

  const activeCount = subscribers.filter((s) => s.subscribed).length;
  const eligibleFilteredIds = filteredSubscribers
    .filter((s) => s.subscribed)
    .map((s) => s.id);

  const selectedEligibleCount = subscribers.filter(
    (s) => s.subscribed && selectedRecipientIds.includes(s.id)
  ).length;

  return (
    <section
      aria-labelledby="step-2-heading"
      className="rounded-md border border-[#DCE4EC] bg-white p-4 space-y-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="step-2-heading"
            className="text-[15px] font-semibold text-[#182536]"
          >
            2. Area recipient management
          </h2>
          <p className="text-xs text-[#526174]">
            Free area-alert simulation — select residents in affected regions.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs text-[#526174] tabular-nums">
          <span>
            Total: <strong className="text-[#182536]">{subscribers.length}</strong>
          </span>
          <span className="h-3 w-px bg-[#DCE4EC]" />
          <span>
            Selected:{' '}
            <strong className="text-[#2878B9]">{selectedEligibleCount}</strong>
          </span>
          <span className="h-3 w-px bg-[#DCE4EC]" />
          <span>
            Active: <strong className="text-[#087B68]">{activeCount}</strong>
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
        <div className="sm:col-span-5 relative">
          <label htmlFor="recipient-search" className="sr-only">
            Search area users or locations
          </label>
          <Search className="h-3.5 w-3.5 text-[#526174] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="recipient-search"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search area users or locations..."
            className="w-full rounded border border-[#DCE4EC] bg-white pl-8 pr-3 py-1.5 text-[13px] text-[#182536] focus:border-[#2878B9] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-4">
          <select
            aria-label="Filter by district"
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
            className="w-full rounded border border-[#DCE4EC] bg-white px-2.5 py-1.5 text-[13px] text-[#182536]"
          >
            <option value="ALL">All districts</option>
            {uniqueDistricts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-3">
          <select
            aria-label="Filter by language"
            value={languageFilter}
            onChange={(e) =>
              setLanguageFilter(e.target.value as 'ALL' | AlertLanguage)
            }
            className="w-full rounded border border-[#DCE4EC] bg-white px-2.5 py-1.5 text-[13px] text-[#182536]"
          >
            <option value="ALL">All languages</option>
            <option value="en">English</option>
            <option value="hi">Hindi</option>
            <option value="mr">Marathi</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-[#526174]">
          Showing {filteredSubscribers.length} of {subscribers.length} area users
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={eligibleFilteredIds.length === 0}
            onClick={() => onSelectAllEligible(eligibleFilteredIds)}
            className="rounded border border-[#DCE4EC] bg-white px-2.5 py-1 text-xs font-medium text-[#182536] hover:bg-[#F3F5F8] disabled:opacity-40"
          >
            Select all
          </button>
          <button
            type="button"
            disabled={selectedEligibleCount === 0}
            onClick={onClearSelection}
            className="rounded border border-[#DCE4EC] bg-white px-2.5 py-1 text-xs font-medium text-[#526174] hover:bg-[#F3F5F8] disabled:opacity-40"
          >
            Clear selection
          </button>
        </div>
      </div>

      {filteredSubscribers.length === 0 ? (
        <div className="rounded border border-dashed border-[#DCE4EC] bg-[#F3F5F8] p-5 text-center space-y-1.5 text-xs text-[#526174]">
          <div className="font-medium text-[#182536]">
            No area users match your search or filters.
          </div>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setDistrictFilter('ALL');
              setLanguageFilter('ALL');
            }}
            className="font-medium text-[#2878B9] hover:underline"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="divide-y divide-[#DCE4EC] border border-[#DCE4EC] rounded overflow-hidden">
          {filteredSubscribers.map((sub) => {
            const isChecked =
              sub.subscribed && selectedRecipientIds.includes(sub.id);

            return (
              <div
                key={sub.id}
                role="button"
                tabIndex={sub.subscribed ? 0 : -1}
                aria-disabled={!sub.subscribed}
                aria-pressed={isChecked}
                onClick={() => {
                  if (sub.subscribed) onToggleRecipient(sub.id);
                }}
                onKeyDown={(e) => {
                  if (sub.subscribed && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    onToggleRecipient(sub.id);
                  }
                }}
                className={`flex items-center justify-between gap-3 px-3 py-2 transition-colors focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#2878B9] ${
                  sub.subscribed
                    ? isChecked
                      ? 'bg-[#EAF2F9]/70 hover:bg-[#EAF2F9] cursor-pointer'
                      : 'bg-white hover:bg-[#F3F5F8] cursor-pointer'
                    : 'bg-[#F3F5F8]/70 opacity-60 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <input
                    type="checkbox"
                    disabled={!sub.subscribed}
                    checked={isChecked}
                    onClick={(e) => e.stopPropagation()}
                    onChange={() => {
                      if (sub.subscribed) onToggleRecipient(sub.id);
                    }}
                    aria-label={`Select ${sub.name}`}
                    className="h-4 w-4 rounded border-[#DCE4EC] text-[#2878B9] shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-[#182536] truncate">
                      {sub.name}
                    </div>
                    <div className="text-[12px] text-[#526174] truncate">
                      {sub.location}, {sub.district}, {sub.state}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="rounded border border-[#DCE4EC] bg-[#F3F5F8] px-1.5 py-0.5 text-[11px] font-medium text-[#182536]">
                    {LANGUAGE_BADGE_MAP[sub.preferredLanguage]}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSubscriptionStatus(sub.id);
                    }}
                    title="Toggle free area-alert status"
                    className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium ${
                      sub.subscribed
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-[#DCE4EC] bg-white text-[#526174]'
                    }`}
                  >
                    {sub.subscribed && <Check className="h-3 w-3" />}
                    {sub.subscribed ? 'Alerts Active' : 'Paused'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

interface PageHeaderProps {
  title: string;
  description: string;
  breadcrumb?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
}

export function PageHeader({
  title,
  description,
  breadcrumb,
  badge,
  actions,
}: PageHeaderProps) {
  const crumbLabel = breadcrumb || title;

  return (
    <header className="border-b border-[#DCE4EC] pb-4 mb-6">
      {/* Subtle Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-[12px] text-[#526174] mb-2"
      >
        <Link
          href="/dashboard"
          className="hover:text-[#2878B9] transition-colors focus:outline-none focus:ring-2 focus:ring-[#2878B9] rounded"
        >
          Overview
        </Link>
        {crumbLabel !== 'Overview' && (
          <>
            <ChevronRight className="h-3 w-3 text-[#94A3B8]" />
            <span className="font-medium text-[#182536]">{crumbLabel}</span>
          </>
        )}
      </nav>

      {/* Editorial Page Heading + Actions */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[23px] sm:text-[25px] font-semibold tracking-tight text-[#182536] leading-tight">
              {title}
            </h1>
            {badge}
          </div>
          <p className="text-[13px] text-[#526174] max-w-2xl leading-snug">
            {description}
          </p>
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {actions}
          </div>
        )}
      </div>
    </header>
  );
}

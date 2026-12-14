'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Waves,
  Radio,
  Database,
  DatabaseZap,
  Cpu,
  BellRing,
  MessageSquare,
  History,
  Settings,
  Shield,
  Menu,
  X,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Info,
  PanelLeftClose,
} from 'lucide-react';
import { useSimulation } from './SimulationProvider';
import { ConfirmDialog } from './ConfirmDialog';

const SIDEBAR_STORAGE_KEY = 'floodshield_sidebar_collapsed_v1';

interface NavGroup {
  title: string;
  items: {
    href: string;
    label: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
  }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'MAIN',
    items: [
      {
        href: '/dashboard',
        label: 'Overview',
        subtitle: 'Flood monitoring and alert simulation',
        icon: LayoutDashboard,
      },
      {
        href: '/events',
        label: 'Flood Events',
        subtitle: 'Event exploration and risk assessment',
        icon: Waves,
      },
      {
        href: '/data-sources',
        label: 'Data Sources',
        subtitle: 'Authority monitoring configuration',
        icon: Radio,
      },
    ],
  },
  {
    title: 'DATA & INTELLIGENCE',
    items: [
      {
        href: '/dataset',
        label: 'Dataset Management',
        subtitle: 'CSV import, schema mapping and flood filtering',
        icon: Database,
      },
      {
        href: '/data-preparation',
        label: 'Data Preparation',
        subtitle: 'Data quality, cleaning, deduplication and shortlisting',
        icon: DatabaseZap,
      },
      {
        href: '/agent',
        label: 'AI Agent Workspace',
        subtitle: 'Structured analysis and execution trace',
        icon: Cpu,
      },
    ],
  },
  {
    title: 'ALERT MANAGEMENT',
    items: [
      {
        href: '/alerts',
        label: 'Alert Generator',
        subtitle: 'Precautionary notice drafting',
        icon: BellRing,
      },
      {
        href: '/whatsapp',
        label: 'WhatsApp Simulator',
        subtitle: 'Area-resident message preview and test dispatch',
        icon: MessageSquare,
      },
      {
        href: '/history',
        label: 'Alert History',
        subtitle: 'Generated notice archive and delivery log',
        icon: History,
      },
    ],
  },
  {
    title: 'CONFIGURATION',
    items: [
      {
        href: '/settings',
        label: 'System Settings',
        subtitle: 'Environment, thresholds and integration status',
        icon: Settings,
      },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const { state, integrationStatus, toasts, dismissToast, resetAllDemoData } =
    useSimulation();

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (saved === 'true') {
        Promise.resolve().then(() => setCollapsed(true));
      }
    } catch {
      // Ignore storage access failures
    }
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const toggleDesktopCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage failures
      }
      return next;
    });
  };

  const isActive = (href: string) => {
    if (href === '/dashboard') {
      return pathname === '/' || pathname === '/dashboard';
    }
    return pathname.startsWith(href);
  };

  const currentNav =
    ALL_NAV_ITEMS.find((item) => isActive(item.href)) || ALL_NAV_ITEMS[0];

  const activeEventsCount = state.events.filter(
    (e) => e.status !== 'Resolved (Simulated)'
  ).length;

  return (
    <div className="min-h-screen flex bg-[#F3F5F8] text-[#182536]">
      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-[#14243A]/60 transition-opacity lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Deep Navy Sidebar (#111D30) */}
      <aside
        aria-label="Sidebar navigation"
        className={`fixed inset-y-0 left-0 z-50 w-[248px] bg-[#111D30] text-slate-200 flex flex-col border-r border-[#1F314D] transition-transform duration-150 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } ${
          collapsed
            ? 'lg:hidden'
            : 'lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between px-4 border-b border-[#1F314D] h-14 shrink-0">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 min-w-0 focus:outline-none focus:ring-2 focus:ring-[#2878B9] rounded"
            onClick={() => setMobileOpen(false)}
            title="FloodShield AI"
          >
            <div className="h-7 w-7 rounded bg-[#2878B9]/25 border border-[#2878B9]/50 flex items-center justify-center text-[#7EC1F4] shrink-0">
              <Shield className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[13px] font-semibold tracking-tight text-white truncate">
                FloodShield AI
              </div>
              <div className="text-[11px] text-slate-400 leading-tight truncate">
                Monitoring &amp; Alert Sim
              </div>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded text-slate-300 hover:text-white hover:bg-[#1A2B45] focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={toggleDesktopCollapse}
            className="hidden lg:inline-flex p-1.5 rounded text-slate-400 hover:text-white hover:bg-[#1A2B45] transition-colors focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
            aria-label="Close sidebar"
            title="Close sidebar"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Groups */}
        <nav
          aria-label="Primary sections"
          className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4"
        >
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-0.5">
              <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400/75">
                {group.title}
              </div>

              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`group/nav relative flex items-center gap-2.5 rounded px-2.5 py-2 text-[13px] transition-colors focus:outline-none focus:ring-2 focus:ring-[#2878B9] ${
                      active
                        ? 'bg-[#2878B9] text-white font-medium'
                        : 'text-slate-300 hover:bg-[#1A2B45] hover:text-white font-normal'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active
                          ? 'text-white'
                          : 'text-slate-400 group-hover/nav:text-slate-200'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-[#1F314D] space-y-2 text-xs shrink-0">
          <div className="rounded bg-[#14243A] border border-[#1F314D] px-3 py-2 space-y-1 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Model</span>
              <span className="text-slate-200 font-medium">
                {integrationStatus?.groq.configured &&
                state.settings.llmProvider === 'groq'
                  ? 'Groq LLM'
                  : 'Rule Fallback'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Dispatch</span>
              <span className="text-teal-300 font-medium">Local Sim</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            title="Reset Demo Data"
            className="w-full flex items-center justify-center gap-2 rounded border border-[#2B4366] bg-[#14243A] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-[#1A2B45] hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" />
            <span>Reset Demo Data</span>
          </button>
        </div>
      </aside>

      {/* Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Global Top Bar */}
        <header className="sticky top-0 z-30 bg-white border-b border-[#DCE4EC] px-4 lg:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded border border-[#DCE4EC] text-[#182536] hover:bg-[#F3F5F8] focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
            >
              <Menu className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={toggleDesktopCollapse}
              className="hidden lg:inline-flex p-1.5 rounded border border-[#DCE4EC] text-[#526174] hover:text-[#182536] hover:bg-[#F3F5F8] transition-colors focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
              aria-label={collapsed ? 'Open sidebar' : 'Close sidebar'}
              aria-expanded={!collapsed}
              title={collapsed ? 'Open sidebar' : 'Close sidebar'}
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="min-w-0 flex items-center gap-2 text-[13px]">
              <span className="text-[#526174] hidden sm:inline">
                FloodShield AI
              </span>
              <span className="text-[#CBD5E1] hidden sm:inline">/</span>
              <span className="font-semibold text-[#182536] truncate">
                {currentNav.label}
              </span>
              <span className="hidden xl:inline text-[#DCE4EC]">|</span>
              <span className="hidden xl:inline text-xs text-[#526174] truncate">
                {currentNav.subtitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden md:flex items-center gap-3 text-xs text-[#526174] tabular-nums">
              <span>
                Active events:{' '}
                <strong className="font-semibold text-[#182536]">
                  {activeEventsCount}
                </strong>
              </span>
              <span className="h-3 w-px bg-[#DCE4EC]" />
              <span>
                Alerts:{' '}
                <strong className="font-semibold text-[#2878B9]">
                  {state.alerts.length}
                </strong>
              </span>
            </div>

            <Link
              href="/alerts"
              className="inline-flex items-center gap-1.5 rounded bg-[#2878B9] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1F649B] transition-colors focus:outline-none focus:ring-2 focus:ring-[#2878B9] focus:ring-offset-1"
            >
              <BellRing className="h-3.5 w-3.5" />
              <span>Generate Alert</span>
            </Link>
          </div>
        </header>

        {/* Main Workspace Container */}
        <main className="flex-1 p-4 sm:p-5 lg:p-6 max-w-[1400px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Confirmation Dialog for Resetting Demo Data */}
      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset all demonstration data?"
        description="This removes uploaded CSV datasets, session alert history, and simulated delivery records, restoring the initial 18 demonstration records."
        confirmLabel="Reset Demo Data"
        onConfirm={() => {
          setResetConfirmOpen(false);
          resetAllDemoData();
        }}
        onCancel={() => setResetConfirmOpen(false)}
      />

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`pointer-events-auto rounded-md border p-3 shadow-sm bg-white flex items-start gap-2.5 ${
                toast.type === 'error'
                  ? 'border-red-300'
                  : toast.type === 'warning'
                  ? 'border-amber-300'
                  : 'border-[#DCE4EC]'
              }`}
            >
              {toast.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
              ) : toast.type === 'warning' || toast.type === 'error' ? (
                <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
              ) : (
                <Info className="h-4 w-4 text-[#2878B9] shrink-0 mt-0.5" />
              )}
              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold text-[#182536]">
                  {toast.title}
                </div>
                {toast.description && (
                  <div className="text-xs text-[#526174] mt-0.5">
                    {toast.description}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="text-[#526174] hover:text-[#182536]"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

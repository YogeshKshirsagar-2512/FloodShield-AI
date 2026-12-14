'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NormalizedFloodEvent, SeverityLevel } from '@/types/event';
import { MapPin, WifiOff } from 'lucide-react';
import { SeverityBadge } from '@/components/shared/Badges';

const SEVERITY_COLORS: Record<SeverityLevel, string> = {
  Low: '#16a34a',
  Moderate: '#d97706',
  High: '#ea580c',
  Severe: '#dc2626',
};

interface FloodMapProps {
  events: NormalizedFloodEvent[];
  selectedEventId: string | null;
  onSelectEvent?: (event: NormalizedFloodEvent) => void;
  heightClass?: string;
}

export function FloodMap({
  events,
  selectedEventId,
  onSelectEvent,
  heightClass = 'h-[380px]',
}: FloodMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<import('leaflet').Map | null>(null);
  const markersLayerRef = useRef<import('leaflet').LayerGroup | null>(null);
  const onSelectEventRef = useRef(onSelectEvent);
  const [tileErrorCount, setTileErrorCount] = useState(0);
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    onSelectEventRef.current = onSelectEvent;
  }, [onSelectEvent]);

  const mappableEvents = useMemo(
    () =>
      events.filter(
        (e) =>
          e.latitude !== null &&
          e.longitude !== null &&
          Number.isFinite(e.latitude) &&
          Number.isFinite(e.longitude)
      ),
    [events]
  );

  const selectedEvent =
    mappableEvents.find((e) => e.id === selectedEventId) ||
    mappableEvents[0] ||
    null;

  useEffect(() => {
    let cancelled = false;

    async function initMap() {
      if (!containerRef.current || mapInstanceRef.current) return;
      const el = containerRef.current as HTMLDivElement & {
        _leaflet_id?: number;
      };
      if (el._leaflet_id) return;
      const L = await import('leaflet');
      if (cancelled || !containerRef.current || mapInstanceRef.current) return;
      if ((containerRef.current as HTMLDivElement & { _leaflet_id?: number })._leaflet_id) {
        return;
      }

      const map = L.map(containerRef.current, {
        center: [21.1458, 79.0882], // Central India default view
        zoom: 4,
        scrollWheelZoom: true,
      });

      const tileLayer = L.tileLayer(
        'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        {
          attribution: '&copy; OpenStreetMap contributors | Simulated Markers',
          maxZoom: 18,
        }
      );

      tileLayer.on('tileerror', () => {
        setTileErrorCount((c) => c + 1);
      });

      tileLayer.addTo(map);
      const layerGroup = L.layerGroup().addTo(map);

      mapInstanceRef.current = map;
      markersLayerRef.current = layerGroup;
      setMapReady(true);
    }

    void initMap();

    return () => {
      cancelled = true;
      setMapReady(false);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markersLayerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    async function renderMarkers() {
      if (!mapReady || !mapInstanceRef.current || !markersLayerRef.current) {
        return;
      }
      const L = await import('leaflet');
      const layer = markersLayerRef.current;
      layer.clearLayers();

      mappableEvents.forEach((ev) => {
        if (ev.latitude === null || ev.longitude === null) return;
        const color = SEVERITY_COLORS[ev.severity];
        const isSelected = ev.id === selectedEventId;

        const marker = L.circleMarker([ev.latitude, ev.longitude], {
          radius: isSelected ? 10 : 7,
          color: isSelected ? '#0f172a' : '#ffffff',
          weight: isSelected ? 3 : 2,
          fillColor: color,
          fillOpacity: 0.9,
        });

        const statusNote = ev.isVerifiedOperational
          ? 'Operational Source'
          : 'SIMULATED EVENT (Not Verified)';

        marker.bindPopup(
          `<div style="min-width:210px;font-family:system-ui,sans-serif;">
            <div style="font-size:10px;font-weight:700;color:#b45309;text-transform:uppercase;margin-bottom:3px;">${statusNote}</div>
            <div style="font-size:13px;font-weight:700;color:#0f172a;">${ev.location}</div>
            <div style="font-size:11px;color:#475569;margin-bottom:6px;">${ev.district}, ${ev.state} (${ev.country})</div>
            <div style="font-size:11px;margin-bottom:4px;">
              <strong>Severity:</strong> ${ev.severity} (Score ${ev.riskScore}/100)
            </div>
            <div style="font-size:11px;margin-bottom:4px;">
              <strong>Rainfall:</strong> ${ev.rainfallMm !== null ? `${ev.rainfallMm} mm` : 'Unavailable'} |
              <strong>River:</strong> ${ev.riverLevelM !== null ? `${ev.riverLevelM} m` : 'Unavailable'}
            </div>
            <div style="font-size:11px;color:#334155;">${ev.description.slice(0, 120)}${ev.description.length > 120 ? '...' : ''}</div>
          </div>`
        );

        marker.on('click', () => {
          onSelectEventRef.current?.(ev);
        });

        marker.addTo(layer);
      });
    }

    void renderMarkers();
  }, [mapReady, mappableEvents, selectedEventId]);

  const showOfflineFallback = tileErrorCount >= 4;

  return (
    <div className="space-y-3">
      <div className="relative rounded-xl border border-slate-200 overflow-hidden bg-slate-100">
        <div ref={containerRef} className={`w-full ${heightClass}`} />

        {/* Graceful Fallback Overlay if OpenStreetMap tiles cannot load */}
        {showOfflineFallback && (
          <div className="absolute inset-0 z-10 bg-slate-900/92 text-slate-100 p-4 flex flex-col justify-between overflow-y-auto">
            <div className="flex items-start justify-between gap-3 border-b border-slate-700 pb-3">
              <div className="flex items-center gap-2 text-amber-300 text-xs font-semibold">
                <WifiOff className="h-4 w-4" />
                OpenStreetMap tiles unavailable – Offline Coordinate Grid Fallback
              </div>
              <span className="text-[11px] text-slate-400">
                {mappableEvents.length} simulated locations
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 py-3">
              {mappableEvents.slice(0, 8).map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => onSelectEvent?.(ev)}
                  className={`text-left rounded-lg border p-2.5 text-xs transition-colors ${
                    ev.id === selectedEventId
                      ? 'border-cyan-400 bg-slate-800'
                      : 'border-slate-700 bg-slate-800/60 hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white truncate">
                      {ev.location}
                    </span>
                    <SeverityBadge severity={ev.severity} />
                  </div>
                  <div className="text-slate-400 mt-1">
                    {ev.district}, {ev.state} • {ev.latitude?.toFixed(2)}°,{' '}
                    {ev.longitude?.toFixed(2)}°
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Map Legend */}
        <div className="bg-white border-t border-slate-200 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            {(['Low', 'Moderate', 'High', 'Severe'] as SeverityLevel[]).map(
              (sev) => (
                <span key={sev} className="inline-flex items-center gap-1.5 text-slate-700">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: SEVERITY_COLORS[sev] }}
                  />
                  {sev}
                </span>
              )
            )}
          </div>
          <span className="text-[11px] font-medium text-amber-800">
            All markers represent simulated events unless marked operationally verified
          </span>
        </div>
      </div>

      {/* Selected Marker Detail Strip */}
      {selectedEvent && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <MapPin className="h-4 w-4 text-sky-600 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="font-semibold text-slate-900 flex flex-wrap items-center gap-2">
                <span>{selectedEvent.location}</span>
                <SeverityBadge severity={selectedEvent.severity} />
                <span className="text-[11px] font-normal text-slate-500">
                  Score: {selectedEvent.riskScore}/100
                </span>
              </div>
              <div className="text-slate-600 mt-0.5">
                {selectedEvent.district}, {selectedEvent.state} •{' '}
                {selectedEvent.isVerifiedOperational
                  ? 'Verified Operational'
                  : 'Simulated Event (Academic Demo)'}
              </div>
            </div>
          </div>
          <div className="text-slate-500">
            Lat {selectedEvent.latitude?.toFixed(3)}, Lon{' '}
            {selectedEvent.longitude?.toFixed(3)}
          </div>
        </div>
      )}
    </div>
  );
}

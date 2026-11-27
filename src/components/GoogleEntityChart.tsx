import React, { useEffect, useRef, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { PIICategory } from '../engine/types';

declare global {
  interface Window {
    google?: {
      charts: {
        load: (version: string, options: { packages: string[] }) => void;
        setOnLoadCallback: (callback: () => void) => void;
      };
      visualization: {
        DataTable: new () => {
          addColumn: (type: string, label: string) => void;
          addRows: (rows: [string, number, string][]) => void;
        };
        BarChart: new (container: HTMLElement) => {
          draw: (data: unknown, options: unknown) => void;
        };
      };
    };
  }
}

interface GoogleChartsProps {
  counts: Record<PIICategory, number>;
}

const CATEGORY_COLORS: Record<PIICategory, string> = {
  email: '#38bdf8',    // sky blue
  phone: '#34d399',    // emerald
  pan: '#f472b6',      // pink
  card: '#fbbf24',     // amber
  aadhaar: '#a78bfa',  // purple
  ip: '#60a5fa',       // blue
};

const CATEGORY_NAMES: Record<PIICategory, string> = {
  email: 'Email',
  phone: 'Phone',
  pan: 'Indian PAN',
  card: 'Credit Card',
  aadhaar: 'Aadhaar',
  ip: 'IPv4 Address',
};

export const GoogleEntityChart: React.FC<GoogleChartsProps> = ({ counts }) => {
  const chartRef = useRef<HTMLDivElement>(null);
  const [chartLoaded, setChartLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    let isMounted = true;

    if (typeof window !== 'undefined' && window.google?.charts) {
      try {
        window.google.charts.load('current', { packages: ['corechart'] });
        window.google.charts.setOnLoadCallback(() => {
          if (isMounted) setChartLoaded(true);
        });
      } catch {
        if (isMounted) setLoadFailed(true);
      }
    } else {
      // If charts library is blocked or not loaded after 2 seconds, trigger fallback
      const timer = setTimeout(() => {
        if (isMounted && !chartLoaded) setLoadFailed(true);
      }, 2000);
      return () => clearTimeout(timer);
    }

    return () => {
      isMounted = false;
    };
  }, [chartLoaded]);

  useEffect(() => {
    if (!chartLoaded || !chartRef.current || !window.google?.visualization) return;

    try {
      const data = new window.google.visualization.DataTable();
      data.addColumn('string', 'Category');
      data.addColumn('number', 'Detected Entities');
      data.addColumn({ type: 'string', role: 'style' } as any, 'Style');

      const rows: [string, number, string][] = [
        [CATEGORY_NAMES.email, counts.email, CATEGORY_COLORS.email],
        [CATEGORY_NAMES.pan, counts.pan, CATEGORY_COLORS.pan],
        [CATEGORY_NAMES.card, counts.card, CATEGORY_COLORS.card],
        [CATEGORY_NAMES.aadhaar, counts.aadhaar, CATEGORY_COLORS.aadhaar],
        [CATEGORY_NAMES.ip, counts.ip, CATEGORY_COLORS.ip],
        [CATEGORY_NAMES.phone, counts.phone, CATEGORY_COLORS.phone],
      ];

      data.addRows(rows);

      const options = {
        title: 'PII Entities Detected by Category',
        titleTextStyle: { color: '#e2e8f0', fontSize: 13, bold: true },
        backgroundColor: 'transparent',
        legend: { position: 'none' },
        hAxis: {
          textStyle: { color: '#94a3b8', fontSize: 11 },
          gridlines: { color: '#1e293b' },
          minValue: 0,
        },
        vAxis: {
          textStyle: { color: '#cbd5e1', fontSize: 12 },
        },
        chartArea: { width: '75%', height: '80%' },
        animation: {
          duration: 400,
          easing: 'out',
          startup: true,
        },
      };

      const chart = new window.google.visualization.BarChart(chartRef.current);
      chart.draw(data, options);
    } catch {
      setLoadFailed(true);
    }
  }, [chartLoaded, counts]);

  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <div className="bg-[#111726] border border-[#1f293d] rounded-xl p-4 shadow-xl">
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-cyan-400" />
          PII Entity Distribution
        </h4>
        <span className="text-xs text-slate-400">Total: {total}</span>
      </div>

      {loadFailed || !chartLoaded ? (
        // Plain accessible fallback component when Google Charts is offline or loading
        <div className="py-2 space-y-2">
          {(Object.keys(counts) as PIICategory[]).map((cat) => {
            const count = counts[cat];
            const maxVal = Math.max(...Object.values(counts), 1);
            const pct = Math.round((count / maxVal) * 100);
            return (
              <div key={cat} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">{CATEGORY_NAMES[cat]}</span>
                  <span className="font-mono text-slate-400 font-semibold">{count}</span>
                </div>
                <div className="w-full bg-[#1a2333] rounded-full h-2 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: CATEGORY_COLORS[cat],
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div ref={chartRef} className="w-full h-48" />
      )}
    </div>
  );
};

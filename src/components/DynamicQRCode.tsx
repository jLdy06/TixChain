import React, { useEffect, useMemo, useState } from 'react';

interface DynamicQRCodeProps {
  seed: string;
  size?: number;
  showCountdown?: boolean;
  label?: string;
}

export const DynamicQRCode: React.FC<DynamicQRCodeProps> = ({
  seed,
  size = 112,
  showCountdown = true,
  label = 'Self-Refreshing QR',
}) => {
  const [tick, setTick] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(15);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTick((t) => t + 1);
          return 15;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const cells = useMemo(() => {
    const grid: boolean[] = [];
    let hash = 2166136261;
    const combined = `${seed}-${tick}`;
    for (let i = 0; i < combined.length; i++) {
      hash ^= combined.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        // Reserve 3x3 finder zones at top-left, top-right, bottom-left
        const inTopLeft = r < 3 && c < 3;
        const inTopRight = r < 3 && c > 5;
        const inBottomLeft = r > 5 && c < 3;
        if (inTopLeft || inTopRight || inBottomLeft) {
          grid.push(false);
        } else {
          const bit = ((hash >>> ((r * 9 + c) % 24)) ^ (r + c + tick)) & 1;
          grid.push(bit === 1);
        }
      }
    }
    return grid;
  }, [seed, tick]);

  return (
    <div className="flex flex-col items-center text-center">
      <div
        className="relative rounded-xl bg-[#ffffff] p-2 shadow-sm border border-[#e3e2e0] flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 100 100" className="w-full h-full text-[#1a1c1b]">
          {/* Finder Patterns */}
          <g fill="currentColor">
            <rect x="4" y="4" width="26" height="26" rx="4" />
            <rect x="9" y="9" width="16" height="16" rx="2" fill="#ffffff" />
            <rect x="13" y="13" width="8" height="8" rx="1" />

            <rect x="70" y="4" width="26" height="26" rx="4" />
            <rect x="75" y="9" width="16" height="16" rx="2" fill="#ffffff" />
            <rect x="79" y="13" width="8" height="8" rx="1" />

            <rect x="4" y="70" width="26" height="26" rx="4" />
            <rect x="9" y="75" width="16" height="16" rx="2" fill="#ffffff" />
            <rect x="13" y="79" width="8" height="8" rx="1" />
          </g>

          {/* Dynamic 9x9 Data Modules */}
          {cells.map((active, idx) => {
            if (!active) return null;
            const r = Math.floor(idx / 9);
            const c = idx % 9;
            const isCenter = r >= 3 && r <= 5 && c >= 3 && c <= 5;
            return (
              <rect
                key={idx}
                x={8 + c * 9.5}
                y={8 + r * 9.5}
                width="7.5"
                height="7.5"
                rx="1.5"
                fill={isCenter ? '#3525cd' : '#1a1c1b'}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span className="w-5 h-5 rounded-full bg-[#3525cd] text-white flex items-center justify-center shadow-sm">
            <span className="material-symbols-outlined text-[12px]">bolt</span>
          </span>
        </div>
      </div>
      {showCountdown && (
        <div className="mt-1.5 space-y-0.5">
          <div className="text-[12px] font-semibold text-[#1a1c1b]">{label}</div>
          <div className="text-[11px] font-medium text-[#006c49] tabular-nums">
            Rotates in {secondsLeft}s · Offline Ready
          </div>
        </div>
      )}
    </div>
  );
};

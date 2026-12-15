import React, { useEffect, useMemo, useState } from 'react';
import { EventItem } from '../types/tixchain';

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

interface EventArtworkProps {
  event: EventItem;
  className?: string;
}

export const EventArtwork: React.FC<EventArtworkProps> = ({
  event,
  className = 'w-full h-full object-cover',
}) => {
  const [imgError, setImgError] = useState(false);

  if (event.imageUrl && !imgError) {
    return (
      <img
        src={event.imageUrl}
        alt={`${event.title} at ${event.venue}`}
        className={className}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
      />
    );
  }

  if (event.svgTheme === 'ballet') {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#23196e] via-[#3525cd] to-[#1a1c1b] relative overflow-hidden flex items-center justify-center p-6">
        <svg
          viewBox="0 0 320 200"
          className="w-full h-full opacity-90"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="stageGlow" cx="50%" cy="35%" r="60%">
              <stop offset="0%" stopColor="#c3c0ff" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#23196e" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="320" height="200" fill="url(#stageGlow)" />
          <path
            d="M30 165 Q160 115 290 165"
            stroke="#e2dfff"
            strokeOpacity="0.45"
            strokeWidth="2"
          />
          <path
            d="M55 178 Q160 135 265 178"
            stroke="#6cf8bb"
            strokeOpacity="0.4"
            strokeWidth="1.5"
          />
          <ellipse
            cx="160"
            cy="148"
            rx="84"
            ry="18"
            fill="#e2dfff"
            fillOpacity="0.14"
            stroke="#c3c0ff"
            strokeOpacity="0.5"
          />
          <circle cx="160" cy="64" r="10" fill="#ffffff" fillOpacity="0.9" />
          <path
            d="M160 76 C145 96, 130 116, 118 134 C144 128, 176 128, 202 134 C190 116, 175 96, 160 76 Z"
            fill="#e2dfff"
            fillOpacity="0.85"
          />
          <path
            d="M118 70 Q160 40 202 70"
            stroke="#6cf8bb"
            strokeWidth="2"
            strokeDasharray="4 4"
          />
        </svg>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-gradient-to-br from-[#e2dfff] via-[#faf9f7] to-[#6cf8bb]/45 relative overflow-hidden flex items-center justify-center p-6">
      <svg
        viewBox="0 0 320 200"
        className="w-full h-full"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="70" cy="54" r="34" fill="#ffb95f" fillOpacity="0.45" />
        <circle cx="248" cy="58" r="28" fill="#4f46e5" fillOpacity="0.18" />
        <circle cx="160" cy="120" r="60" fill="#6cf8bb" fillOpacity="0.35" />
        <rect
          x="74"
          y="78"
          width="172"
          height="84"
          rx="18"
          fill="#ffffff"
          fillOpacity="0.9"
          stroke="#3525cd"
          strokeOpacity="0.25"
          strokeWidth="2"
        />
        <path
          d="M104 122 Q132 95 160 122 T216 122"
          stroke="#3525cd"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle cx="122" cy="104" r="7" fill="#006c49" />
        <circle cx="198" cy="104" r="7" fill="#885500" />
      </svg>
    </div>
  );
};

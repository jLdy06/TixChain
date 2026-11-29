import React, { useState } from 'react';
import { EventItem } from '../types/tixchain';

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

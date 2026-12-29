import React from 'react';

interface LiveGharProps {
  status: 'on' | 'soon' | 'off';
}

/**
 * Pure SVG + CSS isometric cutaway Karachi home ("Live Ghar").
 * Reacts smoothly to live or simulated power status without heavy 3D libraries.
 */
export const LiveGhar: React.FC<LiveGharProps> = ({ status }) => {
  const isOn = status === 'on';
  const isSoon = status === 'soon';
  const isOff = status === 'off';

  return (
    <div
      className={`live-ghar relative mx-auto w-full max-w-[420px] select-none transition-all duration-700 lg:max-w-[500px] ${
        isOff ? 'live-ghar-off' : isSoon ? 'live-ghar-soon' : 'live-ghar-on'
      }`}
      aria-label={`Live Ghar preview: ${
        isOn ? 'Power is on' : isSoon ? 'Outage starting soon' : 'Power outage'
      }`}
    >
      <svg
        viewBox="0 0 360 220"
        className="mx-auto h-auto max-h-[235px] w-full overflow-visible"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Warm window & room glow */}
          <radialGradient id="roomGlowOn" cx="50%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fef08a" stopOpacity="0.92" />
            <stop offset="55%" stopColor="#fde68a" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#fef3c7" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="roomGlowSoon" cx="50%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.82" />
            <stop offset="60%" stopColor="#f59e0b" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="candleHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.95" />
            <stop offset="40%" stopColor="#f59e0b" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="wallLeft" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isOff ? '#1e293b' : '#f8fafc'} />
            <stop offset="100%" stopColor={isOff ? '#0f172a' : '#e2e8f0'} />
          </linearGradient>
          <linearGradient id="wallRight" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isOff ? '#172033' : '#f1f5f9'} />
            <stop offset="100%" stopColor={isOff ? '#0b1120' : '#cbd5e1'} />
          </linearGradient>
          <linearGradient id="floorGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={isOff ? '#111827' : '#d1fae5'} />
            <stop offset="100%" stopColor={isOff ? '#0b1220' : '#a7f3d0'} />
          </linearGradient>
        </defs>

        {/* Stars (visible during outage) */}
        <g
          className="transition-opacity duration-700"
          style={{ opacity: isOff ? 1 : 0 }}
        >
          <circle cx="42" cy="24" r="1.8" fill="#fef08a" className="star-twinkle" />
          <circle cx="88" cy="14" r="1.2" fill="#e2e8f0" className="star-twinkle-delay" />
          <circle cx="145" cy="20" r="1.6" fill="#fef9c3" className="star-twinkle" />
          <circle cx="290" cy="18" r="1.5" fill="#e2e8f0" className="star-twinkle-delay" />
          <circle cx="322" cy="38" r="2" fill="#fef08a" className="star-twinkle" />
          <circle cx="30" cy="60" r="1.2" fill="#cbd5e1" className="star-twinkle-delay" />
          {/* Crescent moon */}
          <path
            d="M312 16a10 10 0 1 0 10 13 8 8 0 1 1-10-13z"
            fill="#fde68a"
            opacity="0.92"
          />
        </g>

        {/* Soft ground shadow */}
        <ellipse
          cx="180"
          cy="205"
          rx="132"
          ry="18"
          fill={isOff ? 'rgba(0,0,0,0.45)' : 'rgba(15,23,42,0.12)'}
          className="transition-all duration-700"
        />

        {/* Isometric Floor Base */}
        <polygon
          points="180,124 304,166 180,206 56,166"
          fill="url(#floorGrad)"
          stroke={isOff ? '#334155' : '#059669'}
          strokeWidth="1.5"
          className="transition-all duration-700"
        />
        {/* Slab thickness */}
        <polygon
          points="56,166 180,206 180,214 56,174"
          fill={isOff ? '#0f172a' : '#047857'}
          opacity="0.85"
        />
        <polygon
          points="304,166 180,206 180,214 304,174"
          fill={isOff ? '#020617' : '#065f46'}
          opacity="0.9"
        />

        {/* Back Left Wall (Lounge) */}
        <polygon
          points="56,88 180,46 180,124 56,166"
          fill="url(#wallLeft)"
          stroke={isOff ? '#334155' : '#cbd5e1'}
          strokeWidth="1.5"
        />
        {/* Back Right Wall (Kitchen / Bedroom) */}
        <polygon
          points="180,46 304,88 304,166 180,124"
          fill="url(#wallRight)"
          stroke={isOff ? '#334155' : '#cbd5e1'}
          strokeWidth="1.5"
        />

        {/* Cutaway Roof Trim (Karachi flat concrete roof / parapet) */}
        <polygon
          points="180,38 310,82 304,88 180,46 56,88 50,82"
          fill={isOff ? '#1e293b' : '#0f172a'}
          stroke={isOff ? '#475569' : '#0f172a'}
          strokeWidth="1"
        />
        {/* Small rooftop water tank silhouette */}
        <rect
          x="232"
          y="34"
          width="24"
          height="18"
          rx="3"
          fill={isOff ? '#334155' : '#334155'}
        />
        <ellipse cx="244" cy="34" rx="12" ry="3" fill={isOff ? '#475569' : '#475569'} />

        {/* Room ambient glow overlays */}
        {!isOff && (
          <>
            <polygon
              points="56,88 180,46 180,124 56,166"
              fill={isSoon ? 'url(#roomGlowSoon)' : 'url(#roomGlowOn)'}
              className={isSoon ? 'ghar-flicker' : ''}
            />
            <polygon
              points="180,46 304,88 304,166 180,124"
              fill={isSoon ? 'url(#roomGlowSoon)' : 'url(#roomGlowOn)'}
              className={isSoon ? 'ghar-flicker' : ''}
            />
          </>
        )}

        {/* Lounge Window (glows warm when ON, amber flicker SOON, dark OFF) */}
        <polygon
          points="78,108 118,94 118,124 78,138"
          fill={isOff ? '#0f172a' : isSoon ? '#fbbf24' : '#fef08a'}
          stroke={isOff ? '#475569' : '#ffffff'}
          strokeWidth="2"
          className={isSoon ? 'ghar-flicker' : 'transition-colors duration-700'}
        />
        <line
          x1="98"
          y1="101"
          x2="98"
          y2="131"
          stroke={isOff ? '#334155' : '#f59e0b'}
          strokeWidth="1.2"
          opacity="0.7"
        />

        {/* Split AC Unit (on back-left wall) */}
        <g>
          <polygon
            points="132,76 168,64 168,76 132,88"
            fill={isOff ? '#334155' : '#ffffff'}
            stroke={isOff ? '#475569' : '#94a3b8'}
            strokeWidth="1.2"
          />
          {/* AC LED indicator */}
          <circle
            cx="162"
            cy="72"
            r="2"
            fill={isOff ? '#475569' : isSoon ? '#f59e0b' : '#10b981'}
          />
          {/* Cool airflow lines when ON */}
          {isOn && (
            <g stroke="#10b981" strokeWidth="2.1" strokeLinecap="round" opacity="0.88">
              <path d="M134 92 Q126 104 132 114" className="ac-breeze" />
              <path d="M148 87 Q140 99 146 109" className="ac-breeze" />
              <path d="M162 82 Q154 94 160 104" className="ac-breeze" />
            </g>
          )}
        </g>

        {/* Ceiling Lights */}
        <g>
          <circle
            cx="126"
            cy="72"
            r="6"
            fill={isOff ? '#334155' : isSoon ? '#fbbf24' : '#fef9c3'}
            className={isSoon ? 'ghar-flicker' : ''}
          />
          <circle
            cx="236"
            cy="72"
            r="6"
            fill={isOff ? '#334155' : isSoon ? '#fbbf24' : '#fef9c3'}
            className={isSoon ? 'ghar-flicker' : ''}
          />
        </g>

        {/* Bigger Spinning Ceiling Fan (center room) */}
        <g transform="translate(180, 92)">
          <line x1="0" y1="-28" x2="0" y2="0" stroke={isOff ? '#475569' : '#334155'} strokeWidth="2.4" />
          <g className={isOn ? 'ghar-fan-spin' : isSoon ? 'ghar-fan-slow' : ''}>
            <ellipse cx="-22" cy="0" rx="19" ry="4.4" fill={isOff ? '#475569' : '#0f766e'} />
            <ellipse cx="22" cy="0" rx="19" ry="4.4" fill={isOff ? '#475569' : '#0f766e'} />
            <ellipse cx="0" cy="-16" rx="4.4" ry="15" fill={isOff ? '#475569' : '#14b8a6'} />
            <ellipse cx="0" cy="16" rx="4.4" ry="15" fill={isOff ? '#475569' : '#14b8a6'} />
          </g>
          <circle cx="0" cy="0" r="5.5" fill={isOff ? '#334155' : '#e2e8f0'} stroke="#0f172a" strokeWidth="1.2" />
        </g>

        {/* LED TV (on back-right wall) */}
        <g>
          <polygon
            points="196,76 238,90 238,116 196,102"
            fill={isOff ? '#0f172a' : isSoon ? '#78350f' : '#065f46'}
            stroke="#0f172a"
            strokeWidth="2.5"
          />
          {!isOff && (
            <polygon
              points="200,80 234,91 234,111 200,100"
              fill={isSoon ? '#f59e0b' : '#34d399'}
              opacity={isSoon ? 0.45 : 0.7}
            />
          )}
        </g>

        {/* Refrigerator (kitchen right side) */}
        <g>
          <polygon
            points="256,96 286,106 286,154 256,144"
            fill={isOff ? '#334155' : '#f8fafc'}
            stroke={isOff ? '#475569' : '#94a3b8'}
            strokeWidth="1.4"
          />
          <line
            x1="256"
            y1="115"
            x2="286"
            y2="125"
            stroke={isOff ? '#475569' : '#cbd5e1'}
            strokeWidth="1.5"
          />
          {/* Fridge LED dot */}
          <circle cx="262" cy="108" r="1.6" fill={isOff ? '#475569' : '#10b981'} />
        </g>

        {/* Sofa / Lounge Table */}
        <polygon
          points="102,158 148,142 164,148 118,164"
          fill={isOff ? '#1e293b' : '#0d9488'}
          stroke={isOff ? '#334155' : '#0f766e'}
          strokeWidth="1"
        />
        <polygon
          points="158,168 188,158 206,164 176,174"
          fill={isOff ? '#334155' : '#92400e'}
        />

        {/* Warm Candle Glow during Outage */}
        <g
          className="transition-opacity duration-700"
          style={{ opacity: isOff ? 1 : 0 }}
        >
          <circle cx="182" cy="150" r="34" fill="url(#candleHalo)" className="candle-breathe" />
          <rect x="179" y="152" width="6" height="12" rx="1.5" fill="#fef3c7" />
          <ellipse cx="182" cy="148" rx="3.2" ry="5.5" fill="#fbbf24" className="candle-breathe" />
          <ellipse cx="182" cy="149" rx="1.6" ry="3" fill="#fef9c3" />
        </g>
      </svg>
    </div>
  );
};


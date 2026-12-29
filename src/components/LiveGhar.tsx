import React, { useId } from 'react';

interface LiveGharProps {
  status: 'on' | 'soon' | 'off';
}

/* a = along right wall, b = along left wall (0 to 1), h = height */
const pt = (a: number, b: number, h = 0) =>
  `${180 + 124 * (a - b)},${124 + 42 * (a + b) - h}`;

const poly = (...p: string[]) => p.join(' ');

interface BoxProps {
  a: [number, number];
  b: [number, number];
  h: number;
  z?: number;
  top: string;
  left: string;
  right: string;
}

const IsoBox: React.FC<BoxProps> = ({ a: [a1, a2], b: [b1, b2], h, z = 0, top, left, right }) => (
  <g>
    <polygon points={poly(pt(a1, b2, z), pt(a2, b2, z), pt(a2, b2, z + h), pt(a1, b2, z + h))} fill={left} />
    <polygon points={poly(pt(a2, b1, z), pt(a2, b2, z), pt(a2, b2, z + h), pt(a2, b1, z + h))} fill={right} />
    <polygon points={poly(pt(a1, b1, z + h), pt(a2, b1, z + h), pt(a2, b2, z + h), pt(a1, b2, z + h))} fill={top} />
  </g>
);

export const LiveGhar: React.FC<LiveGharProps> = ({ status }) => {
  const id = useId().replace(/:/g, '');
  const off = status === 'off';
  const soon = status === 'soon';
  const c = (day: string, night: string) => (off ? night : day);
  const light = soon ? '#fbbf24' : '#fde68a';
  const flicker = soon ? 'ghar-flicker' : '';

  return (
    <div
      role="img"
      aria-label={`Live Ghar: ${off ? 'Power outage' : soon ? 'Outage starting soon' : 'Power is on'}`}
      className="live-ghar relative mx-auto w-full max-w-[260px] select-none sm:max-w-[420px] lg:max-w-[500px]"
    >
      <svg viewBox="0 0 360 226" className="h-auto w-full overflow-visible">
        <defs>
          <linearGradient id={`${id}wl`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={c('#fffbeb', '#1e293b')} />
            <stop offset="100%" stopColor={c('#e7e5e4', '#111827')} />
          </linearGradient>
          <linearGradient id={`${id}wr`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={c('#f5f5f4', '#172033')} />
            <stop offset="100%" stopColor={c('#d6d3d1', '#0b1120')} />
          </linearGradient>
          <radialGradient id={`${id}glow`}>
            <stop offset="0%" stopColor={light} stopOpacity="0.75" />
            <stop offset="100%" stopColor={light} stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${id}candle`}>
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.85" />
            <stop offset="45%" stopColor="#f59e0b" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Night sky */}
        <g style={{ opacity: off ? 1 : 0, transition: 'opacity .7s' }}>
          {[[42, 24], [88, 14], [145, 20], [290, 18], [336, 56], [30, 60]].map(([x, y], i) => (
            <circle key={x} cx={x} cy={y} r="1.5" fill="#fef9c3" className={i % 2 ? 'star-twinkle-delay' : 'star-twinkle'} />
          ))}
          <path d="M312 16a10 10 0 1 0 10 13 8 8 0 1 1-10-13z" fill="#fde68a" />
        </g>

        <ellipse cx="180" cy="212" rx="138" ry="13" fill="#000" opacity={off ? 0.45 : 0.12} />

        {/* Water tank behind the wall */}
        <rect x="232" y="38" width="24" height="30" rx="3" fill="#334155" />
        <ellipse cx="244" cy="38" rx="12" ry="3.5" fill="#64748b" />

        {/* Walls and roof trim */}
        <polygon points="56,88 180,46 180,124 56,166" fill={`url(#${id}wl)`} />
        <polygon points="180,46 304,88 304,166 180,124" fill={`url(#${id}wr)`} />
        <polygon points="180,38 310,82 304,88 180,46 56,88 50,82" fill={c('#0f172a', '#334155')} />
        <line x1="180" y1="46" x2="180" y2="124" stroke={c('#d6d3d1', '#334155')} />

        {/* Floor */}
        <polygon points={poly(pt(0, 0), pt(1, 0), pt(1, 1), pt(0, 1))} fill={c('#e7c9a0', '#1a1f2e')} />
        {[0.2, 0.4, 0.6, 0.8].map((b) => (
          <polyline key={b} points={poly(pt(0, b), pt(1, b))} stroke={c('#d4ac7d', '#252b3b')} strokeWidth="0.8" />
        ))}
        <polygon points="56,166 180,208 180,216 56,174" fill={c('#047857', '#0f172a')} />
        <polygon points="304,166 180,208 180,216 304,174" fill={c('#065f46', '#020617')} />

        {/* Left wall: window and AC */}
        <g transform="matrix(1,-0.3387,0,1,56,88)">
          <rect x="20" y="29" width="48" height="33" rx="1" fill={off ? '#1e3a5f' : '#bae6fd'} stroke={c('#fff', '#475569')} strokeWidth="3" />
          <path d="M44 29V62M20 45H68" stroke={c('#fff', '#475569')} strokeWidth="1.5" />
          <path d="M17 26h12q-2 20-7 40h-5zM71 26H59q2 20 7 40h5z" fill={c('#0d9488', '#134e4a')} />
          <rect x="24" y="6" width="40" height="13" rx="4" fill={c('#fff', '#334155')} stroke={c('#a8a29e', '#475569')} />
          <path d="M28 15H56" stroke={c('#a8a29e', '#475569')} />
          <circle cx="59" cy="11" r="1.5" fill={off ? '#475569' : '#10b981'} />
          {!off && (
            <path d="M30 21q-4 6 1 13M44 21q-4 6 1 13M58 21q-4 6 1 13" fill="none" stroke="#0ea5e9" strokeWidth="2" strokeLinecap="round" className="ac-breeze" />
          )}
        </g>

        {/* Right wall: TV */}
        <g transform="matrix(1,0.3387,0,1,180,46)">
          <rect x="24" y="26" width="46" height="29" rx="2" fill="#0f172a" />
          <rect x="27" y="29" width="40" height="23" fill={off ? '#111827' : soon ? '#fbbf24' : '#38bdf8'} className={flicker} />
          {!off && <path d="M27 52l12-13 8 8 7-6 13 11z" fill="#059669" />}
        </g>

        {/* Room light */}
        {!off && (
          <g className={flicker} style={{ pointerEvents: 'none' }}>
            <ellipse cx="180" cy="92" rx="105" ry="55" fill={`url(#${id}glow)`} />
            <ellipse cx="180" cy="166" rx="100" ry="36" fill={`url(#${id}glow)`} />
          </g>
        )}

        {/* Rug */}
        <polygon points={poly(pt(0.26, 0.26), pt(0.8, 0.26), pt(0.8, 0.8), pt(0.26, 0.8))} fill={c('#0f766e', '#132a2a')} opacity="0.85" />

        {/* TV unit and fridge */}
        <IsoBox a={[0.16, 0.6]} b={[0, 0.11]} h={11} top={c('#a16207', '#334155')} left={c('#854d0e', '#1e293b')} right={c('#713f12', '#0f172a')} />
        <IsoBox a={[0.74, 0.93]} b={[0.01, 0.17]} h={50} top={c('#fff', '#475569')} left={c('#e2e8f0', '#334155')} right={c('#cbd5e1', '#1e293b')} />
        <polyline points={poly(pt(0.74, 0.17, 33), pt(0.93, 0.17, 33), pt(0.93, 0.01, 33))} fill="none" stroke={c('#94a3b8', '#475569')} />

        {/* Sofa */}
        <IsoBox a={[0, 0.07]} b={[0.3, 0.76]} h={23} top={c('#14b8a6', '#263449')} left={c('#0f766e', '#1e293b')} right={c('#0d9488', '#1e293b')} />
        <IsoBox a={[0.07, 0.22]} b={[0.3, 0.76]} h={10} top={c('#2dd4bf', '#334155')} left={c('#0f766e', '#1e293b')} right={c('#0d9488', '#263449')} />
        <IsoBox a={[0.07, 0.22]} b={[0.71, 0.76]} h={15} top={c('#14b8a6', '#334155')} left={c('#0f766e', '#1e293b')} right={c('#0d9488', '#263449')} />

        {/* Table */}
        <IsoBox a={[0.45, 0.62]} b={[0.45, 0.62]} h={8} top="transparent" left={c('#78350f', '#1e293b')} right={c('#451a03', '#0f172a')} />
        <IsoBox a={[0.41, 0.66]} b={[0.41, 0.66]} z={8} h={3} top={c('#b45309', '#475569')} left={c('#92400e', '#334155')} right={c('#78350f', '#1e293b')} />

        {/* Plant */}
        <path d="M284 164q-14-12-8-22 9 5 8 22 0-22 9-28 7 14-9 28 8-14 17-13-2 13-17 13" fill={c('#16a34a', '#14532d')} />
        <path d="M277 163h14l-3 12h-8z" fill={c('#c2410c', '#431407')} />

        {/* Ceiling fan */}
        <line x1="180" y1="46" x2="180" y2="74" stroke={c('#57534e', '#64748b')} strokeWidth="2.5" />
        <g transform="translate(180 76) scale(1 0.36)">
          <g className={off ? '' : 'ghar-fan-spin'}>
            {[0, 120, 240].map((r) => (
              <rect key={r} x="6" y="-6" width="34" height="12" rx="6" transform={`rotate(${r})`} fill={c('#78350f', '#475569')} />
            ))}
          </g>
          <circle r="9" fill={c('#d6d3d1', '#334155')} />
        </g>
        <circle cx="180" cy="83" r="4" fill={off ? '#475569' : light} className={flicker} />

        {/* Candle on the table */}
        <g style={{ opacity: off ? 1 : 0, transition: 'opacity .7s' }}>
          <circle cx="180" cy="147" r="52" fill={`url(#${id}candle)`} className="candle-breathe" />
          <ellipse cx="180" cy="158" rx="7" ry="2.5" fill="#94a3b8" />
          <rect x="177" y="146" width="6" height="12" rx="1.5" fill="#fef3c7" />
          <path d="M180 134q7 8 0 12-7-4 0-12z" fill="#fbbf24" className="candle-breathe" />
        </g>
      </svg>
    </div>
  );
};

import React from 'react';

interface CalorieRingProps {
  consumed: number;
  burned: number;
  cap: number;
}

export const CalorieRing: React.FC<CalorieRingProps> = ({ consumed, burned, cap }) => {
  const net = Math.max(0, consumed - burned);
  const remaining = cap - net;
  const isOver = remaining < 0;
  const pct = cap > 0 ? Math.min(100, Math.round((net / cap) * 100)) : 0;

  const size = 164;
  const stroke = 13;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', gap: 16, flexWrap: 'wrap' }}>
      <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={isOver ? '#e11d48' : pct > 85 ? '#f59e0b' : '#0f766e'}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 0.35s ease, stroke 0.2s ease' }}
          />
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
          }}
        >
          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            {isOver ? 'Over Cap' : 'Remaining'}
          </span>
          <span style={{ fontSize: '1.75rem', fontWeight: 800, color: isOver ? '#e11d48' : '#0f172a', lineHeight: 1.1 }}>
            {Math.abs(remaining).toLocaleString()}
          </span>
          <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>kcal</span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 160, flex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: '#f8faf9', borderRadius: 12 }}>
          <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 600 }}>Daily Cap</span>
          <span style={{ fontWeight: 700 }}>{cap.toLocaleString()} kcal</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: '#f8faf9', borderRadius: 12 }}>
          <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 600 }}>Food Intake</span>
          <span style={{ fontWeight: 700, color: '#0f766e' }}>+{consumed.toLocaleString()} kcal</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: '#f8faf9', borderRadius: 12 }}>
          <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 600 }}>Burned</span>
          <span style={{ fontWeight: 700, color: '#0284c7' }}>-{burned.toLocaleString()} kcal</span>
        </div>
      </div>
    </div>
  );
};

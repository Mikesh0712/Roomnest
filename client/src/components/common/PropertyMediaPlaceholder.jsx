import React from 'react';
import { Building2, MapPin } from 'lucide-react';

export const PropertyMediaPlaceholder = ({ city, locality, propertyType, compact = false }) => (
  <div
    style={{
      width: '100%',
      height: '100%',
      minHeight: compact ? '100%' : 180,
      background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #134e4a 100%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#cbd5e1',
      padding: compact ? 8 : 16,
      textAlign: 'center',
      gap: compact ? 4 : 8
    }}
  >
    <div
      style={{
        width: compact ? 30 : 44,
        height: compact ? 30 : 44,
        borderRadius: 12,
        background: 'rgba(20, 184, 166, 0.16)',
        border: '1px solid rgba(45, 212, 191, 0.3)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#2dd4bf'
      }}
    >
      <Building2 size={compact ? 15 : 22} />
    </div>
    {!compact && (
      <>
        <div style={{ fontSize: 12, fontWeight: 700, color: '#f8fafc', letterSpacing: 0.2 }}>
          {propertyType || 'PG / Hostel'} · {city || 'India'}
        </div>
        <div style={{ fontSize: 11, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 4 }}>
          <MapPin size={11} />
          <span>{locality || city} · Property Photos Awaited</span>
        </div>
      </>
    )}
  </div>
);

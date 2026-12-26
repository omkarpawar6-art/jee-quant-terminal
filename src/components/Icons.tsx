import React from 'react';

interface IconProps {
  className?: string;
  style?: React.CSSProperties;
}

export const ActivityIcon: React.FC<IconProps> = ({ className = '', style }) => (
  <svg className={`svg-icon ${className}`} style={style} viewBox="0 0 24 24">
    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
  </svg>
);

export const LayersIcon: React.FC<IconProps> = ({ className = '' }) => (
  <svg className={`svg-icon ${className}`} viewBox="0 0 24 24">
    <polygon points="12 2 2 7 12 12 22 7 12 2" />
    <polyline points="2 17 12 22 22 17" />
    <polyline points="2 12 12 17 22 12" />
  </svg>
);

export const UploadIcon: React.FC<IconProps> = ({ className = '' }) => (
  <svg className={`svg-icon ${className}`} viewBox="0 0 24 24">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="17 8 12 3 7 8" />
    <line x1="12" y1="3" x2="12" y2="15" />
  </svg>
);

export const HelpIcon: React.FC<IconProps> = ({ className = '' }) => (
  <svg className={`svg-icon ${className}`} viewBox="0 0 24 24">
    <circle cx="12" cy="12" r="10" />
    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);

export const PlayIcon: React.FC<IconProps> = ({ className = '' }) => (
  <svg className={`svg-icon ${className}`} style={{ fill: 'currentColor' }} viewBox="0 0 24 24">
    <polygon points="5 3 19 12 5 21 5 3" />
  </svg>
);

export const DatabaseIcon: React.FC<IconProps> = ({ className = '' }) => (
  <svg className={`svg-icon ${className}`} viewBox="0 0 24 24">
    <ellipse cx="12" cy="5" rx="9" ry="3" />
    <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
    <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
  </svg>
);

export const SlidersIcon: React.FC<IconProps> = ({ className = '' }) => (
  <svg className={`svg-icon ${className}`} viewBox="0 0 24 24">
    <line x1="4" y1="21" x2="4" y2="14" />
    <line x1="4" y1="10" x2="4" y2="3" />
    <line x1="12" y1="21" x2="12" y2="12" />
    <line x1="12" y1="8" x2="12" y2="3" />
    <line x1="20" y1="21" x2="20" y2="16" />
    <line x1="20" y1="12" x2="20" y2="3" />
    <line x1="1" y1="14" x2="7" y2="14" />
    <line x1="9" y1="8" x2="15" y2="8" />
    <line x1="17" y1="16" x2="23" y2="16" />
  </svg>
);

export const BarChartIcon: React.FC<IconProps> = ({ className = '' }) => (
  <svg className={`svg-icon ${className}`} viewBox="0 0 24 24">
    <line x1="18" y1="20" x2="18" y2="10" />
    <line x1="12" y1="20" x2="12" y2="4" />
    <line x1="6" y1="20" x2="6" y2="14" />
  </svg>
);

export const CrosshairIcon: React.FC<IconProps> = ({ className = '' }) => (
  <svg className={`svg-icon ${className}`} viewBox="0 0 24 24">
    <circle cx="12" cy="12" r="10" />
    <line x1="22" y1="12" x2="18" y2="12" />
    <line x1="6" y1="12" x2="2" y2="12" />
    <line x1="12" y1="6" x2="12" y2="2" />
    <line x1="12" y1="22" x2="12" y2="18" />
  </svg>
);

export const GitCompareIcon: React.FC<IconProps> = ({ className = '' }) => (
  <svg className={`svg-icon ${className}`} viewBox="0 0 24 24">
    <circle cx="18" cy="18" r="3" />
    <circle cx="6" cy="6" r="3" />
    <path d="M13 6h3a2 2 0 0 1 2 2v7" />
    <path d="M11 18H8a2 2 0 0 1-2-2V9" />
  </svg>
);

export const ZapIcon: React.FC<IconProps> = ({ className = '' }) => (
  <svg className={`svg-icon ${className}`} viewBox="0 0 24 24">
    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
  </svg>
);

export const FileTextIcon: React.FC<IconProps> = ({ className = '' }) => (
  <svg className={`svg-icon ${className}`} viewBox="0 0 24 24">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
  </svg>
);

export const GridIcon: React.FC<IconProps> = ({ className = '' }) => (
  <svg className={`svg-icon ${className}`} viewBox="0 0 24 24">
    <rect x="3" y="3" width="7" height="7" />
    <rect x="14" y="3" width="7" height="7" />
    <rect x="14" y="14" width="7" height="7" />
    <rect x="3" y="14" width="7" height="7" />
  </svg>
);

export const SparkIcon: React.FC<IconProps> = ({ className = '' }) => (
  <svg className={`svg-icon ${className}`} viewBox="0 0 24 24">
    <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
  </svg>
);

export const AwardIcon: React.FC<IconProps> = ({ className = '' }) => (
  <svg className={`svg-icon ${className}`} viewBox="0 0 24 24">
    <circle cx="12" cy="8" r="6" />
    <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
  </svg>
);

export const InfoIcon: React.FC<IconProps> = ({ className = '' }) => (
  <svg className={`svg-icon ${className}`} viewBox="0 0 24 24">
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="16" x2="12" y2="12" />
    <line x1="12" y1="8" x2="12.01" y2="8" />
  </svg>
);

export const RefreshIcon: React.FC<IconProps> = ({ className = '' }) => (
  <svg className={`svg-icon ${className}`} viewBox="0 0 24 24">
    <polyline points="23 4 23 10 17 10" />
    <polyline points="1 20 1 14 7 14" />
    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
  </svg>
);

export const DownloadIcon: React.FC<IconProps> = ({ className = '' }) => (
  <svg className={`svg-icon ${className}`} viewBox="0 0 24 24">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);

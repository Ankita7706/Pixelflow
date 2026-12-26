import React from 'react';

interface IconProps {
  size?: number;
  className?: string;
}

export const PixelComputerIcon: React.FC<IconProps> = ({ size = 24, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    <path
      fill="currentColor"
      d="M2 3h20v14H2V3zm2 2v10h16V5H4zm5 13h6v2h3v2H6v-2h3v-2z"
    />
    <rect x="6" y="7" width="2" height="2" fill="currentColor" />
    <rect x="9" y="7" width="6" height="2" fill="currentColor" />
    <rect x="6" y="11" width="10" height="2" fill="currentColor" />
  </svg>
);

export const PixelCheckBoxIcon: React.FC<IconProps & { checked?: boolean }> = ({
  size = 20,
  checked = false,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    <path fill="currentColor" d="M3 3h18v18H3V3zm2 2v14h14V5H5z" />
    {checked && (
      <path
        fill="currentColor"
        d="M7 12h2v2h2v-2h2v-2h2V8h2v2h-2v2h-2v2h-2v2H9v-2H7v-2z"
      />
    )}
  </svg>
);

export const PixelClockIcon: React.FC<IconProps> = ({ size = 22, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    <path
      fill="currentColor"
      d="M7 2h10v2h3v3h2v10h-2v3h-3v2H7v-2H4v-3H2V7h2V4h3V2zm0 2v2H4v12h3v2h10v-2h3V6h-3V4H7zm4 3h2v5h4v2h-6V7z"
    />
  </svg>
);

export const PixelBoltIcon: React.FC<IconProps> = ({ size = 22, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    <path
      fill="currentColor"
      d="M12 2h4v4h-2v4h5v2h-2v2h-2v2h-2v2h-2v4H9v-4h2v-4H6v-2h2v-2h2V8h2V2z"
    />
  </svg>
);

export const PixelChartIcon: React.FC<IconProps> = ({ size = 22, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    <path
      fill="currentColor"
      d="M2 2h2v18h18v2H2V2zm4 10h4v6H6v-6zm6-6h4v12h-4V6zm6 3h4v9h-4V9z"
    />
  </svg>
);

export const PixelAlertIcon: React.FC<IconProps> = ({ size = 20, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    <path
      fill="currentColor"
      d="M10 3h4v2h2v4h2v4h2v4h2v4H2v-4h2v-4h2V9h2V5h2V3zm0 4v6h4V7h-4zm0 8v3h4v-3h-4z"
    />
  </svg>
);

export const PixelTrashIcon: React.FC<IconProps> = ({ size = 18, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    <path
      fill="currentColor"
      d="M8 2h8v2h5v2H3V4h5V2zM5 8h14v14H5V8zm2 2v10h10V10H7zm2 2h2v6H9v-6zm4 0h2v6h-2v-6z"
    />
  </svg>
);

export const PixelEditIcon: React.FC<IconProps> = ({ size = 18, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    <path
      fill="currentColor"
      d="M16 3h5v5h-2V6h-2v2h-2V6h2V5h-1V3zm-2 4h2v2h-2V7zm-2 2h2v2h-2V9zm-2 2h2v2h-2v-2zm-2 2h2v2H8v-2zm-2 2h2v2H6v-2zm-2 2h2v2h2v2H4v-4z"
    />
  </svg>
);

export const PixelPlusIcon: React.FC<IconProps> = ({ size = 18, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    <path fill="currentColor" d="M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7V4z" />
  </svg>
);

export const PixelTrophyIcon: React.FC<IconProps> = ({ size = 22, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    <path
      fill="currentColor"
      d="M6 3h12v2h4v6h-2v2h-2v2h-3v2h-2v2h4v2H7v-2h4v-2H9v-2H6v-2H4v-2H2V5h4V3zm0 4H4v4h2V7zm12 0v4h2V7h-2zM8 5v8h8V5H8z"
    />
  </svg>
);

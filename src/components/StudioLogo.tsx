import { useId } from 'react';

interface StudioLogoProps {
  size?: number;
  className?: string;
}

export function StudioLogo({ size = 36, className = '' }: StudioLogoProps) {
  const uid = useId().replace(/:/g, '');
  const bgId = `${uid}-bg`;
  const blushId = `${uid}-blush`;
  const photoId = `${uid}-photo`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={bgId} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1D4ED8" />
          <stop offset="58%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#7DD3FC" />
        </linearGradient>
        <radialGradient id={blushId} cx="52" cy="54" r="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F9A8D4" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#F9A8D4" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={photoId} x1="20" y1="20" x2="44" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#93C5FD" />
        </linearGradient>
      </defs>

      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${bgId})`} />
      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${blushId})`} />
      <rect
        x="2.75"
        y="2.75"
        width="58.5"
        height="58.5"
        rx="15.25"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="1.5"
      />

      <g transform="rotate(-8 27 32)">
        <rect x="13" y="15" width="28" height="33" rx="4" fill="rgba(255,255,255,0.45)" />
      </g>

      <g transform="rotate(5 34 33)">
        <rect x="19" y="15" width="30" height="35" rx="4.5" fill="#FFFFFF" />
        <rect x="22.5" y="18.5" width="23" height="22" rx="2.5" fill={`url(#${photoId})`} />
        <circle cx="39.5" cy="23.5" r="3" fill="rgba(255,255,255,0.42)" />
        <path
          d="M34 36.2C34 36.2 27.6 32.1 27.6 27.8C27.6 25.7 29.3 24.2 31.1 24.2C32.3 24.2 33.4 24.9 34 25.9C34.6 24.9 35.7 24.2 36.9 24.2C38.7 24.2 40.4 25.7 40.4 27.8C40.4 32.1 34 36.2 34 36.2Z"
          fill="#FBCFE8"
        />
      </g>

      <path
        d="M50 11L51.4 15.1L55.5 16.5L51.4 17.9L50 22L48.6 17.9L44.5 16.5L48.6 15.1L50 11Z"
        fill="#FEF08A"
      />
    </svg>
  );
}

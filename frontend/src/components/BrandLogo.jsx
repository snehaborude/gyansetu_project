/**
 * Custom editorial vector mark for GyanSetu ("Knowledge Bridge").
 * Combines a minimal bridge arch (Setu) with an open book (Gyan) using flat,
 * crisp geometric paths — no gradients or stock icon boxes.
 */
export default function BrandLogo({ size = 36, variant = 'dark', className = '' }) {
  const isDark = variant === 'dark';
  const primary = isDark ? '#ffffff' : '#0f2942';
  const accent = isDark ? '#2dd4bf' : '#0d9488';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Subtle architectural frame */}
      <rect
        x="1.5"
        y="1.5"
        width="37"
        height="37"
        rx="8"
        stroke={accent}
        strokeWidth="1.75"
        strokeOpacity={isDark ? '0.65' : '0.45'}
      />

      {/* Open book wings forming the upper silhouette (Gyan) */}
      <path
        d="M8 14.5C11.8 14.5 16.2 15.6 20 18.2C23.8 15.6 28.2 14.5 32 14.5V22.5C28.2 22.5 23.8 23.4 20 26C16.2 23.4 11.8 22.5 8 22.5V14.5Z"
        stroke={primary}
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Central book spine */}
      <line
        x1="20"
        y1="18.2"
        x2="20"
        y2="26"
        stroke={accent}
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Bridge arch spanning beneath the book (Setu) */}
      <path
        d="M7.5 30.5H32.5"
        stroke={accent}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M11 30.5C11 26.8 14.9 25.4 20 25.4C25.1 25.4 29 26.8 29 30.5"
        stroke={accent}
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

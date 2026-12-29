import React from 'react';

interface BrandIconProps {
  className?: string;
}

/**
 * Custom Bijli Buddy brand mark: stylized Karachi home silhouette
 * enclosing a vibrant energy bolt spark.
 */
export const BrandIcon: React.FC<BrandIconProps> = ({ className = 'h-6 w-6' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Minimal home roof + frame */}
    <path
      d="M5 14.5L16 5.5L27 14.5V24.5C27 25.88 25.88 27 24.5 27H7.5C6.12 27 5 25.88 5 24.5V14.5Z"
      fill="rgba(255,255,255,0.16)"
      stroke="white"
      strokeWidth="2.1"
      strokeLinejoin="round"
    />
    {/* Inner glowing energy bolt */}
    <path
      d="M17.2 10.5L11.8 18H16L14.8 23.2L20.4 15.6H16.2L17.2 10.5Z"
      fill="#d9f99d"
      stroke="#14532d"
      strokeWidth="0.6"
      strokeLinejoin="round"
    />
  </svg>
);


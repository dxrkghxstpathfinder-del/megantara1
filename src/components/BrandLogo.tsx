import React from 'react';

export function BrandLogo({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="36" height="36" rx="8" fill="#0F172A" />
      <path
        d="M18 7C11.9249 7 7 11.9249 7 18C7 24.0751 11.9249 29 18 29V18H29C29 11.9249 24.0751 7 18 7Z"
        fill="#2563EB"
      />
      <path
        d="M18 18H29C29 24.0751 24.0751 29 18 29V18Z"
        fill="#38BDF8"
      />
      <circle cx="18" cy="18" r="4.2" fill="#FFFFFF" />
      <circle cx="18" cy="18" r="1.8" fill="#16A34A" />
    </svg>
  );
}

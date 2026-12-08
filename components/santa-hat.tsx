'use client';

import React from 'react';
import { useIsClient } from '@/hooks/use-is-client';
import { useNewYearEffectsEnabled } from '@/lib/new-year';

/**
 * A tiny Santa hat for the brand mark. Decorative only, and it follows the
 * same preference as the snow toggle.
 */
export function SantaHat({ className = '' }: { className?: string }) {
  const mounted = useIsClient();
  const enabled = useNewYearEffectsEnabled();

  if (!mounted || !enabled) return null;

  return (
    <svg
      viewBox="0 0 32 24"
      aria-hidden="true"
      focusable="false"
      className={`pointer-events-none absolute ${className}`}
    >
      <path
        d="M5 18C5.8 9 12.6 3.2 20.9 4.1c4.2.5 6.6 2.6 7.2 6.2.4 2.4.1 5.2-.2 7.7H5Z"
        fill="var(--holiday-red)"
      />
      <path
        d="M24.6 4.4c2.5 1.1 3.8 3.2 3.8 6.2 0 2.4-.2 5-.5 7.4h-3.1c.4-2.8.6-5.7.4-8.2-.1-2.2-.3-4.1-.6-5.4Z"
        fill="var(--holiday-red-shade)"
      />
      <rect x="2" y="16.5" width="28" height="6" rx="3" fill="#ffffff" />
      <circle cx="24.5" cy="4.2" r="3.4" fill="#ffffff" />
    </svg>
  );
}

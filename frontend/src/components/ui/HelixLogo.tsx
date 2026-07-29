import React from "react";

export function HelixLogo({ className = "h-5 w-5", glow = true }: { className?: string; glow?: boolean }) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <defs>
        <linearGradient id="helixLogoGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f59e0b" />
          <stop offset="50%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#06b6d4" />
        </linearGradient>

        <linearGradient id="helixLogoGrad2" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#06b6d4" />
          <stop offset="50%" stopColor="#ec4899" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>

      {/* Strand 1 */}
      <path
        d="M 22,22 C 38,38 62,38 78,22 C 62,38 38,62 22,78 C 38,62 62,62 78,78"
        stroke="url(#helixLogoGrad1)"
        strokeWidth="10"
        strokeLinecap="round"
      />

      {/* Strand 2 */}
      <path
        d="M 78,22 C 62,38 38,38 22,22 C 38,38 62,62 78,78 C 62,62 38,62 22,78"
        stroke="url(#helixLogoGrad2)"
        strokeWidth="8"
        strokeLinecap="round"
        opacity="0.9"
      />

      {/* Connector Nodes */}
      <line x1="33" y1="33" x2="67" y2="33" stroke="#f59e0b" strokeWidth="3" strokeDasharray="3 3" opacity="0.8" />
      <line x1="33" y1="67" x2="67" y2="67" stroke="#06b6d4" strokeWidth="3" strokeDasharray="3 3" opacity="0.8" />

      {/* Center Core Node */}
      <circle cx="50" cy="50" r="9" fill="#a855f7" />
      <circle cx="50" cy="50" r="4" fill="#ffffff" />
      
      {/* Node Bulbs */}
      <circle cx="33" cy="33" r="4.5" fill="#f59e0b" />
      <circle cx="67" cy="33" r="4.5" fill="#f59e0b" />
      <circle cx="33" cy="67" r="4.5" fill="#06b6d4" />
      <circle cx="67" cy="67" r="4.5" fill="#06b6d4" />
    </svg>
  );
}

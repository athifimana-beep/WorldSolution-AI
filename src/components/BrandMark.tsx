export function BrandMark({ size = 28 }: { size?: number }) {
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
      <circle cx="18" cy="18" r="16" stroke="#22D3EE" strokeWidth="1.5" strokeOpacity="0.45" />
      <ellipse cx="18" cy="18" rx="7.5" ry="15.5" stroke="#22D3EE" strokeWidth="1.25" strokeOpacity="0.7" />
      <ellipse cx="18" cy="18" rx="15.5" ry="6.5" stroke="#38BDF8" strokeWidth="1.25" strokeOpacity="0.55" />
      <circle cx="18" cy="18" r="3" fill="#22D3EE" />
      <circle cx="25.5" cy="11.5" r="1.8" fill="#E0F2FE" />
      <circle cx="10.5" cy="24.5" r="1.6" fill="#38BDF8" />
    </svg>
  );
}

export function OrbitalLattice() {
  return (
    <svg
      viewBox="0 0 420 420"
      className="w-full h-full max-w-[360px] text-cyan-400 select-none pointer-events-none"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="ws-core-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.22" />
          <stop offset="55%" stopColor="#1D4ED8" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#060B18" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="210" cy="210" r="190" fill="url(#ws-core-glow)" />
      <g className="animate-slow-orbit">
        <circle cx="210" cy="210" r="158" stroke="currentColor" strokeOpacity="0.18" strokeDasharray="3 9" />
        <circle cx="210" cy="52" r="4.2" fill="#22D3EE" />
        <circle cx="348" cy="285" r="3.2" fill="#60A5FA" />
        <circle cx="72" cy="285" r="3.2" fill="#38BDF8" />
      </g>
      <g className="animate-slow-orbit-reverse">
        <circle cx="210" cy="210" r="122" stroke="#60A5FA" strokeOpacity="0.22" />
        <ellipse cx="210" cy="210" rx="122" ry="48" stroke="#22D3EE" strokeOpacity="0.24" transform="rotate(-24 210 210)" />
        <ellipse cx="210" cy="210" rx="122" ry="48" stroke="#93C5FD" strokeOpacity="0.18" transform="rotate(38 210 210)" />
        <circle cx="322" cy="166" r="3" fill="#E0F2FE" />
        <circle cx="110" cy="155" r="2.6" fill="#22D3EE" />
      </g>
      <circle cx="210" cy="210" r="68" stroke="#22D3EE" strokeOpacity="0.28" strokeWidth="1" />
      <ellipse cx="210" cy="210" rx="34" ry="68" stroke="#22D3EE" strokeOpacity="0.24" />
      <ellipse cx="210" cy="210" rx="68" ry="26" stroke="#38BDF8" strokeOpacity="0.22" />
      <circle cx="210" cy="210" r="5" fill="#22D3EE" />
    </svg>
  );
}

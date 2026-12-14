import React from "react";

export function ZuvvoLogo({
  light = false,
  compact = false,
}: {
  light?: boolean;
  compact?: boolean;
}) {
  const textColor = light ? "text-[#FCF9EC]" : "text-[#00105B]";
  const markFill = light ? "#FCF9EC" : "#00105B";
  const accentFill = light ? "#C9B5E0" : "#6061B6";

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${textColor}`}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect x="2" y="2" width="24" height="24" rx="6" stroke={markFill} strokeWidth="1.75" />
        <path d="M8 9.5H20L9.5 18.5H20" stroke={markFill} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="20" cy="9.5" r="2" fill={accentFill} />
        <circle cx="8" cy="18.5" r="2" fill={accentFill} />
      </svg>
      {!compact && (
        <span className="text-[17px] font-semibold tracking-tight leading-none">ZUVVO</span>
      )}
    </span>
  );
}

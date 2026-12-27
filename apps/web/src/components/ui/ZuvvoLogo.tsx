export function ZuvvoLogo({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 select-none ${light ? "text-white" : "text-[#101e5e]"}`}>
      <svg
        width="36"
        height="36"
        viewBox="0 0 64 64"
        role="img"
        aria-label={compact ? "ZUVVO" : undefined}
        aria-hidden={!compact}
      >
        <rect width="64" height="64" rx="16" fill={light ? "#fff" : "#101e5e"} />
        <path d="M12 23 20 13H52L44 23Z" fill={light ? "#666bd8" : "#a6acff"} />
        <path d="M52 13V24L24 51H12V40L39 13Z" fill={light ? "#101e5e" : "#fff"} />
        <path d="M12 51 22 41H52L44 51Z" fill={light ? "#008976" : "#53dfcf"} />
      </svg>
      {!compact && <span className="text-[20px] font-bold leading-none tracking-[-.045em]">ZUVVO</span>}
    </span>
  );
}

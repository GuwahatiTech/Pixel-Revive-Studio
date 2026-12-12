interface StudioLogoProps {
  compact?: boolean;
}

export function StudioLogo({ compact = false }: StudioLogoProps) {
  return (
    <div className="flex items-center gap-2.5 shrink-0">
      <svg
        width="28"
        height="28"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="1.5" y="1.5" width="25" height="25" rx="6" fill="#121A2B" stroke="#28385A" strokeWidth="1.25" />
        <path d="M7.5 19.5V8.5H13.2C15.6 8.5 17.2 9.9 17.2 12.1C17.2 14.3 15.6 15.7 13.2 15.7H10.2V19.5H7.5Z" fill="#3B82F6" />
        <rect x="10.2" y="10.8" width="2.8" height="2.6" rx="0.6" fill="#0B0E14" />
        <path d="M16.2 19.5L19.8 14.2L21.5 16.5L19.4 19.5H16.2Z" fill="#8B5CF6" />
        <rect x="18.2" y="8.5" width="2.6" height="2.6" rx="0.6" fill="#A78BFA" />
      </svg>
      {!compact && (
        <span className="font-display text-[15px] font-semibold tracking-tight text-white whitespace-nowrap">
          PixelRevive Studio
        </span>
      )}
    </div>
  );
}

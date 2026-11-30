interface BolKhataLogoProps {
  className?: string;
}

export function BolKhataLogo({ className = "h-8 w-8" }: BolKhataLogoProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 64"
      fill="none"
      className={className}
    >
      <path
        d="M12 18a6 6 0 0 1 6-6h28a6 6 0 0 1 6 6v22a6 6 0 0 1-6 6H25.5L15 54.2c-1.3 1-3 .1-3-1.5V18Z"
        fill="#ffffff"
      />
      <rect x="17" y="21" width="12" height="4.5" rx="2.25" fill="#0f766e" />
      <rect x="17" y="29" width="9" height="4.5" rx="2.25" fill="#0f766e" />
      <rect x="17" y="37" width="12" height="4.5" rx="2.25" fill="#0f766e" opacity="0.35" />
      <rect x="33.5" y="24" width="4" height="12" rx="2" fill="#f59e0b" />
      <rect x="39.5" y="18.5" width="4" height="23" rx="2" fill="#f59e0b" />
      <rect x="45.5" y="24" width="4" height="12" rx="2" fill="#f59e0b" />
    </svg>
  );
}

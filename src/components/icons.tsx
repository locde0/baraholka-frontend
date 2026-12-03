export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="var(--accent)" />
      <path
        d="M9 12.5V9.75C9 9.34 9.34 9 9.75 9H16.1c.2 0 .39.08.53.22l6.9 6.9c.3.3.3.77 0 1.06l-6.35 6.35c-.3.3-.77.3-1.06 0l-6.9-6.9A.75.75 0 0 1 9 16.1V12.5Z"
        fill="var(--accent-contrast)"
      />
      <circle cx="12.75" cy="12.75" r="1.6" fill="var(--accent)" />
    </svg>
  )
}

/** The four-square mark, as Microsoft's sign-in button guidelines require. */
export function MicrosoftMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 21 21" aria-hidden="true">
      <rect x="1" y="1" width="9" height="9" fill="#f25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
      <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
      <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
    </svg>
  )
}

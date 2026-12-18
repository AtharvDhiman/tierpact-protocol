export function Asterisk({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 32 32"
      width="32"
      height="32"
      fill="currentColor"
      aria-hidden="true"
    >
      {[0, 72, 144, 216, 288].map((angle) => (
        <path
          key={angle}
          transform={'rotate(' + angle + ' 16 16)'}
          d="M16 16.9C14.9 14 11.4 8.7 11.4 5.6a4.6 4.6 0 0 1 9.2 0C20.6 8.7 17.1 14 16 16.9Z"
        />
      ))}
    </svg>
  )
}

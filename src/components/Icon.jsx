const PATHS = {
  bottle: (
    <>
      <path d="M9.5 3h5v3.1c0 .6.2 1.2.6 1.6l1.7 2c.5.6.7 1.3.7 2V20a1 1 0 0 1-1 1H7.5a1 1 0 0 1-1-1v-8.3c0-.7.2-1.4.7-2l1.7-2c.4-.4.6-1 .6-1.6V3Z" />
      <path d="M8 12.5h8" />
      <path d="M8 16.5h8" />
    </>
  ),
  flask: (
    <>
      <path d="M9 3h6" />
      <path d="M10 3v6.2L5.4 17a2.4 2.4 0 0 0 2.1 3.5h9a2.4 2.4 0 0 0 2.1-3.5L14 9.2V3" />
      <path d="M7.2 15h9.6" />
    </>
  ),
  glass: (
    <>
      <path d="M4 4h16l-8 9-8-9Z" />
      <path d="M12 13v7" />
      <path d="M8 21h8" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4 4" />
    </>
  ),
  star: (
    <path d="m12 3.4 2.7 5.4 6 .9-4.3 4.2 1 6-5.4-2.8-5.4 2.8 1-6L3.3 9.7l6-.9L12 3.4Z" />
  ),
  heart: (
    <path d="M12 20.2S4 15.5 4 10.3a4.2 4.2 0 0 1 8-1.8 4.2 4.2 0 0 1 8 1.8c0 5.2-8 9.9-8 9.9Z" />
  ),
  trash: (
    <>
      <path d="M4 7h16" />
      <path d="M9.5 7V4.8h5V7" />
      <path d="m6 7 .8 12a2 2 0 0 0 2 1.9h6.4a2 2 0 0 0 2-1.9L18 7" />
      <path d="M10 10.8v6M14 10.8v6" />
    </>
  ),
  edit: (
    <>
      <path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17v3Z" />
      <path d="m13.5 6.5 3 3" />
    </>
  ),
  close: <path d="m6 6 12 12M18 6 6 18" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 6.5" />,
  water: (
    <path d="M12 3.5s6 6.2 6 10.2a6 6 0 0 1-12 0c0-4 6-10.2 6-10.2Z" />
  ),
  spark: (
    <path d="M12 3.5 13.7 9l5.5 1.7-5.5 1.7L12 18l-1.7-5.6L4.8 10.7 10.3 9 12 3.5Z" />
  ),
  print: (
    <>
      <path d="M7 9V3.8h10V9" />
      <path d="M7 18H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <path d="M7 14h10v6.2H7z" />
    </>
  ),
  chevron: <path d="m6 9.5 6 6 6-6" />,
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2.2" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
      <path d="M12 14.5v2" />
    </>
  ),
  unlock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2.2" />
      <path d="M8 10.5V8a4 4 0 0 1 7.7-1.4" />
      <path d="M12 14.5v2" />
    </>
  ),
  logout: (
    <>
      <path d="M15 4.5h3a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-3" />
      <path d="m10 8-4 4 4 4" />
      <path d="M6 12h9" />
    </>
  ),
  cloudOff: (
    <>
      <path d="M7.5 18.5a4.5 4.5 0 0 1-.6-8.9A6 6 0 0 1 18 9.6a4 4 0 0 1 1.1 7.9" />
      <path d="m4 4 16 16" />
    </>
  ),
  install: (
    <>
      <rect x="6.5" y="2.5" width="11" height="19" rx="2.4" />
      <path d="M10.5 5.8h3" />
      <path d="M12 9.5v5" />
      <path d="m9.7 12.2 2.3 2.3 2.3-2.3" />
    </>
  ),
  bell: (
    <>
      <path d="M18 8.5a6 6 0 0 0-12 0c0 6.5-2.5 8.5-2.5 8.5h17S18 15 18 8.5Z" />
      <path d="M13.7 20.5a2 2 0 0 1-3.4 0" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.4" />
      <path d="M8 3v4M16 3v4M3.5 10h17" />
    </>
  ),
}

export default function Icon({
  name,
  size = 20,
  strokeWidth = 1.7,
  className = '',
  ...rest
}) {
  const content = PATHS[name]
  if (!content) return null

  return (
    <svg
      className={`icon ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {content}
    </svg>
  )
}

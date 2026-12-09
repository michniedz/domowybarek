const SHAPES = {
  apple: (
    <>
      <path
        d="M32 21c-4-4-10-4-13 0-3 3-4 8-3 13 1 8 5 16 9 19 2 1 4 1 6 0 4-3 8-11 9-19 1-5 0-10-3-13-3-4-9-4-13 0Z"
        fill="#d4576a"
      />
      <path d="M32 22v29" stroke="#b03e52" strokeWidth="1.4" opacity=".45" />
      <path
        d="M32 20c-3-4-3-8-1-11"
        fill="none"
        stroke="#6b4423"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path d="M33 11c5-5 11-4 14-1-3 4-9 5-14 3Z" fill="#5c9d4c" />
      <ellipse
        cx="22.5"
        cy="28"
        rx="4.5"
        ry="6.5"
        fill="#fff"
        opacity=".22"
        transform="rotate(-24 22.5 28)"
      />
    </>
  ),
  pear: (
    <>
      <path
        d="M32 14c-5 0-8 4-8 9 0 3 1 5 0 8-2 6-8 10-8 17 0 6 7 11 16 11s16-5 16-11c0-7-6-11-8-17-1-3 0-5 0-8 0-5-3-9-8-9Z"
        fill="#c9d36b"
      />
      <path d="M32 15c-1-3-1-5 1-7" fill="none" stroke="#6b4423" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M33 9c4-4 9-3 12 0-3 3-8 4-12 2Z" fill="#5c9d4c" />
      <ellipse
        cx="25"
        cy="39"
        rx="4.5"
        ry="7"
        fill="#fff"
        opacity=".24"
        transform="rotate(-20 25 39)"
      />
      <path d="M28 50c3 2 6 2 8 0" stroke="#a9b54c" strokeWidth="1.5" fill="none" opacity=".6" />
    </>
  ),
  strawberry: (
    <>
      <path
        d="M32 20c-11 0-19 7-19 17 0 10 12 20 19 25 7-5 19-15 19-25 0-10-8-17-19-17Z"
        fill="#d95362"
      />
      <path
        d="M18 20c3-5 8-7 14-7s11 2 14 7c-4 3-9 4-14 4s-10-1-14-4Z"
        fill="#4f9a4d"
      />
      <path d="M32 13v7" stroke="#3f7d3f" strokeWidth="2.4" strokeLinecap="round" />
      <g fill="#ffe9a6">
        <ellipse cx="24" cy="30" rx="1.5" ry="2.3" />
        <ellipse cx="32" cy="29" rx="1.5" ry="2.3" />
        <ellipse cx="40" cy="30" rx="1.5" ry="2.3" />
        <ellipse cx="21" cy="39" rx="1.5" ry="2.3" />
        <ellipse cx="29" cy="38" rx="1.5" ry="2.3" />
        <ellipse cx="37" cy="39" rx="1.5" ry="2.3" />
        <ellipse cx="44" cy="40" rx="1.5" ry="2.3" />
        <ellipse cx="27" cy="47" rx="1.5" ry="2.3" />
        <ellipse cx="35" cy="47" rx="1.5" ry="2.3" />
        <ellipse cx="32" cy="55" rx="1.5" ry="2.3" />
      </g>
      <ellipse cx="23" cy="27" rx="4" ry="5" fill="#fff" opacity=".18" transform="rotate(-20 23 27)" />
    </>
  ),
  quince: (
    <>
      <path
        d="M32 15c-5 0-9 4-9 9 0 3 1 5 0 8-2 6-8 10-8 17 0 7 8 12 17 12s17-5 17-12c0-7-6-11-8-17-1-3 0-5 0-8 0-5-4-9-9-9Z"
        fill="#f0c14b"
      />
      <path d="M32 16c-1-3-1-5 1-7" fill="none" stroke="#6b4423" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M33 10c4-4 9-3 12 0-3 3-8 4-12 2Z" fill="#5c9d4c" />
      <circle cx="24" cy="41" r="2.4" fill="#d9a52e" opacity=".5" />
      <circle cx="38" cy="45" r="2" fill="#d9a52e" opacity=".5" />
      <circle cx="31" cy="52" r="1.8" fill="#d9a52e" opacity=".45" />
      <ellipse
        cx="25"
        cy="38"
        rx="4.5"
        ry="6.5"
        fill="#fff"
        opacity=".22"
        transform="rotate(-20 25 38)"
      />
    </>
  ),
  mirabelle: (
    <>
      <circle cx="27" cy="42" r="12" fill="#f4c542" />
      <circle cx="41" cy="35" r="10" fill="#f8d86a" />
      <path d="M27 30c2 4 2 25 0 24" stroke="#d9a72c" strokeWidth="1.2" opacity=".55" fill="none" />
      <path d="M41 25c1 3 1 18 0 20" stroke="#d9a72c" strokeWidth="1.1" opacity=".5" fill="none" />
      <path d="M27 30c0-7 2-12 6-16" fill="none" stroke="#6b4423" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M41 25c1-5 4-8 8-9" fill="none" stroke="#6b4423" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M33 14c4-3 8-2 11 1-3 3-7 3-11 1Z" fill="#5c9d4c" />
      <ellipse cx="23" cy="37" rx="3.5" ry="4.5" fill="#fff" opacity=".22" transform="rotate(-25 23 37)" />
    </>
  ),
  'yellow-plum': (
    <>
      <ellipse cx="32" cy="39" rx="15" ry="19" fill="#efc34e" />
      <path d="M32 21v36" stroke="#d9a72c" strokeWidth="1.5" opacity=".55" />
      <path d="M32 22c0-6 2-10 7-13" fill="none" stroke="#6b4423" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M39 10c5-3 9-1 11 2-3 3-7 3-11 1Z" fill="#5c9d4c" />
      <ellipse
        cx="25"
        cy="32"
        rx="4.5"
        ry="6.5"
        fill="#fff"
        opacity=".22"
        transform="rotate(-24 25 32)"
      />
    </>
  ),
  elderflower: (
    <>
      <path
        d="M32 50V31M32 39l-10-12M32 39l10-12"
        fill="none"
        stroke="#5f8f4d"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path d="M18 49c-7-2-11-7-12-13 6-1 11 2 14 7Z" fill="#6b9e5a" />
      <path d="M46 49c7-2 11-7 12-13-6-1-11 2-14 7Z" fill="#6b9e5a" />
      <g fill="#f8f1e3" stroke="#ddd0b6" strokeWidth=".9">
        <circle cx="32" cy="15" r="6.5" />
        <circle cx="23" cy="22" r="6" />
        <circle cx="41" cy="22" r="6" />
        <circle cx="28" cy="30" r="5.5" />
        <circle cx="37" cy="30" r="5.5" />
        <circle cx="32" cy="23" r="5" />
      </g>
      <g fill="#e7c05c">
        <circle cx="32" cy="15" r="1.7" />
        <circle cx="23" cy="22" r="1.6" />
        <circle cx="41" cy="22" r="1.6" />
        <circle cx="28" cy="30" r="1.4" />
        <circle cx="37" cy="30" r="1.4" />
        <circle cx="32" cy="23" r="1.4" />
      </g>
      <circle cx="29.5" cy="12" r="1.7" fill="#fff" opacity=".55" />
    </>
  ),
  'circle-yellow': (
    <>
      <circle cx="32" cy="32" r="22" fill="#f2c14e" />
      <circle cx="32" cy="32" r="22" fill="none" stroke="#c79a2f" strokeWidth="2" opacity=".55" />
      <ellipse cx="25" cy="24" rx="6" ry="4" fill="#fff" opacity=".3" transform="rotate(-30 25 24)" />
    </>
  ),
  'circle-red': (
    <>
      <circle cx="32" cy="32" r="22" fill="#d1596b" />
      <circle cx="32" cy="32" r="22" fill="none" stroke="#a53f50" strokeWidth="2" opacity=".55" />
      <ellipse cx="25" cy="24" rx="6" ry="4" fill="#fff" opacity=".3" transform="rotate(-30 25 24)" />
    </>
  ),
  'circle-purple': (
    <>
      <circle cx="32" cy="32" r="22" fill="#8b5bd6" />
      <circle cx="32" cy="32" r="22" fill="none" stroke="#6d43b0" strokeWidth="2" opacity=".55" />
      <ellipse cx="25" cy="24" rx="6" ry="4" fill="#fff" opacity=".3" transform="rotate(-30 25 24)" />
    </>
  ),
}

export default function CustomIcon({ name }) {
  const shape = SHAPES[name]
  if (!shape) return null

  return (
    <svg
      viewBox="0 0 64 64"
      width="100%"
      height="100%"
      aria-hidden="true"
      focusable="false"
    >
      {shape}
    </svg>
  )
}

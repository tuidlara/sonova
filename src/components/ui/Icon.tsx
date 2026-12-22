const symbols = {
  orbit: <>
    <circle cx="12" cy="12" r="7.5" />
    <ellipse cx="12" cy="12" rx="11.6" ry="3.8" transform="rotate(-35 12 12)" />
  </>,
  chevron: <path d="m6 9 6 6 6-6"/>,
  settings: <>
    <path d="M3 7h5m4 0h9M3 17h10m4 0h4" />
    <circle cx="10" cy="7" r="2.3" /><circle cx="15" cy="17" r="2.3" />
  </>,
  expand: <path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>,
  shrink: <path d="M9 4v5H4m11-5v5h5M4 15h5v5m6 0v-5h5"/>,
  wave: <path d="M2 11v2m4-6v10m4-14v18m4-13v8m4-11v14m4-9v4"/>,
  play: <path fill="currentColor" stroke="none" d="M6 5.2c0-1.5 1.4-2.2 2.6-1.5l11 6.8a1.75 1.75 0 0 1 0 3l-11 6.8C7.4 21 6 20.3 6 18.8Z"/>,
  pause: <path d="M8 5v14M16 5v14" strokeWidth="4" />,
  volume: <path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14" />,
  muted: <path d="M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5" />,
  close: <path d="M6 6l12 12M6 18 18 6" />,
  upload: <path d="M12 15V3M7 8l5-5 5 5M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>,
  check: <path d="m4 12 5 5L20 6"/>,
}

export type IconName = keyof typeof symbols

export function Icon({ name, size = 21 }: { name: IconName; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round">
      {symbols[name]}
    </svg>
  )
}

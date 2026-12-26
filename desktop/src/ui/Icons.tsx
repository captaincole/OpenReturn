/* Minimal crisp 15px stroke icons for native desktop chrome (zero icon-pack bloat). */

interface IconProps {
  className?: string;
}

function Svg({
  children,
  className = "h-4 w-4 shrink-0",
}: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {children}
    </svg>
  );
}

export const IconOverview = (props: IconProps) => (
  <Svg {...props}>
    <rect x="2" y="2" width="5" height="5" rx="1" />
    <rect x="9" y="2" width="5" height="5" rx="1" />
    <rect x="2" y="9" width="5" height="5" rx="1" />
    <rect x="9" y="9" width="5" height="5" rx="1" />
  </Svg>
);

export const IconChat = (props: IconProps) => (
  <Svg {...props}>
    <path d="M2.5 3.5h11a1 1 0 0 1 1 1v6.5a1 1 0 0 1-1 1H6l-3 2.5V12H2.5a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z" />
  </Svg>
);

export const IconScale = (props: IconProps) => (
  <Svg {...props}>
    <path d="M8 2v12M4 14h8M3 5l5-1.5L13 5M3 5l-1.5 4h3L3 5Zm10 0-1.5 4h3L13 5Z" />
  </Svg>
);

export const IconForms = (props: IconProps) => (
  <Svg {...props}>
    <path d="M4 2h5.5L13 5.5V14H4V2Z" />
    <path d="M9.5 2v3.5H13M6 8h4M6 10.5h4" />
  </Svg>
);

export const IconDocuments = (props: IconProps) => (
  <Svg {...props}>
    <path d="M2 4.5h4l1.5 1.5H14v7H2v-8.5Z" />
    <path d="M2 4.5V3h4l1.5 1.5" />
  </Svg>
);

export const IconLedger = (props: IconProps) => (
  <Svg {...props}>
    <rect x="2" y="2.5" width="12" height="11" rx="1.2" />
    <path d="M2 6h12M6 6v7.5" />
  </Svg>
);

export const IconAsk = (props: IconProps) => (
  <Svg {...props}>
    <circle cx="7.2" cy="7.2" r="4.7" />
    <path d="m10.8 10.8 3 3" />
  </Svg>
);

/* A page with a magnifier on it: a return that is read, not prepared. */
export const IconAnalyze = (props: IconProps) => (
  <Svg {...props}>
    <path d="M9.5 2H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" />
    <path d="M9.5 2 13 5.5V7" />
    <circle cx="10.6" cy="10.6" r="2.4" />
    <path d="m12.4 12.4 1.8 1.8" />
  </Svg>
);

export const IconLibrary = (props: IconProps) => (
  <Svg {...props}>
    <path d="M2.5 3h3.5a2 2 0 0 1 2 2v8.5a1.5 1.5 0 0 0-1.5-1.5H2.5V3Z" />
    <path d="M13.5 3H10a2 2 0 0 0-2 2v8.5A1.5 1.5 0 0 1 9.5 12h4V3Z" />
  </Svg>
);

/* Two sliders. A small gear with rays reads as a sun, next to the theme button's sun. */
export const IconEvals = (props: IconProps) => (
  <Svg {...props}>
    <path d="M2.5 13.5h11M4.5 13.5V9M8 13.5V5M11.5 13.5V2.5" />
  </Svg>
);

export const IconSettings = (props: IconProps) => (
  <Svg {...props}>
    <path d="M2 5h5.2M10.8 5H14M2 11h2.2M7.8 11H14" />
    <circle cx="9" cy="5" r="1.8" />
    <circle cx="6" cy="11" r="1.8" />
  </Svg>
);

export const IconInspector = (props: IconProps) => (
  <Svg {...props}>
    <rect x="1.8" y="2.5" width="12.4" height="11" rx="1.4" />
    <path d="M10 2.5v11" />
  </Svg>
);

export const IconUpload = (props: IconProps) => (
  <Svg {...props}>
    <path d="M8 10.5V3m0 0L5.2 5.8M8 3l2.8 2.8M2.5 11.5v1.2a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-1.2" />
  </Svg>
);

export const IconPlus = (props: IconProps) => (
  <Svg {...props}>
    <path d="M8 3v10M3 8h10" />
  </Svg>
);

export const IconPencil = (props: IconProps) => (
  <Svg {...props}>
    <path d="M10.8 2.6l2.6 2.6-7.7 7.7-3.2.6.6-3.2zM9.2 4.2l2.6 2.6" />
  </Svg>
);

export const IconTrash = (props: IconProps) => (
  <Svg {...props}>
    <path d="M2.8 4.4h10.4M6 4.2V2.6h4v1.6M4.2 4.6l.6 8.8h6.4l.6-8.8M6.8 7v4M9.2 7v4" />
  </Svg>
);

export const IconSun = (props: IconProps) => (
  <Svg {...props}>
    <circle cx="8" cy="8" r="2.8" />
    <path d="M8 1.5v1.4M8 13.1v1.4M1.5 8h1.4M13.1 8h1.4M3.4 3.4l1 1M11.6 11.6l1 1M12.6 3.4l-1 1M4.4 11.6l-1 1" />
  </Svg>
);

export const IconMoon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M13.2 9.6A5.4 5.4 0 0 1 6.4 2.8a5.5 5.5 0 1 0 6.8 6.8Z" />
  </Svg>
);

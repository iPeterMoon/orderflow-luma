// Iconos SVG en línea: trazo con currentColor, decorativos (aria-hidden).
import type { ReactNode, SVGProps } from 'react';

function Icon({ children, ...props }: SVGProps<SVGSVGElement> & { children: ReactNode }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export const IconCreated = () => (
  <Icon>
    <circle cx="8" cy="8" r="5.5" />
    <path d="M8 5.25V8l1.75 1.25" />
  </Icon>
);

export const IconConfirmed = () => (
  <Icon>
    <circle cx="8" cy="8" r="5.5" />
    <path d="m5.6 8.1 1.7 1.7 3.2-3.4" />
  </Icon>
);

export const IconCancelled = () => (
  <Icon>
    <circle cx="8" cy="8" r="5.5" />
    <path d="m6 6 4 4M10 6l-4 4" />
  </Icon>
);

export const IconAlert = () => (
  <Icon>
    <path d="M8 2.5 14 13H2L8 2.5Z" />
    <path d="M8 6.5v2.75M8 11.25v.01" />
  </Icon>
);

export const IconPending = () => (
  <Icon>
    <circle cx="8" cy="8" r="5.5" strokeDasharray="2.4 2.4" />
  </Icon>
);

export const IconRefresh = () => (
  <Icon>
    <path d="M13 8a5 5 0 1 1-1.46-3.54" />
    <path d="M13 2.75V5h-2.25" />
  </Icon>
);

export const IconMoon = () => (
  <Icon>
    <path d="M13 9.6A5.5 5.5 0 0 1 6.4 3a5.5 5.5 0 1 0 6.6 6.6Z" />
  </Icon>
);

export const IconSun = () => (
  <Icon>
    <circle cx="8" cy="8" r="2.75" />
    <path d="M8 1.75v1.5M8 12.75v1.5M1.75 8h1.5M12.75 8h1.5M3.6 3.6l1.05 1.05M11.35 11.35l1.05 1.05M3.6 12.4l1.05-1.05M11.35 4.65l1.05-1.05" />
  </Icon>
);

export const IconSearch = () => (
  <Icon>
    <circle cx="7" cy="7" r="4.25" />
    <path d="m10.25 10.25 3.25 3.25" />
  </Icon>
);

export const IconClose = () => (
  <Icon>
    <path d="m4.5 4.5 7 7M11.5 4.5l-7 7" />
  </Icon>
);

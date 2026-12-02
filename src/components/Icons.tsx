import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function baseProps(props: IconProps): IconProps {
  return {
    width: 18,
    height: 18,
    viewBox: "0 0 20 20",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.65,
    strokeLinecap: "square",
    strokeLinejoin: "miter",
    "aria-hidden": true,
    ...props,
  };
}

export function KeyIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <circle cx="6.5" cy="10" r="3.5" />
      <path d="M10 10h7.5M14.5 10v3M17.5 10v2.25" />
    </svg>
  );
}

export function LockClosedIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <rect x="4" y="9" width="12" height="8.5" rx="1.5" />
      <path d="M6.5 9V6.5a3.5 3.5 0 0 1 7 0V9" />
      <path d="M10 12.25v2.25" />
    </svg>
  );
}

export function LockOpenIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <rect x="4" y="9" width="12" height="8.5" rx="1.5" />
      <path d="M6.5 9V6.5a3.5 3.5 0 0 1 6.7-1.4" />
      <path d="M10 12.25v2.25" />
    </svg>
  );
}

export function SealValidIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M10 2.25 16.5 4.75v4.9c0 3.7-2.6 6.85-6.5 8.1-3.9-1.25-6.5-4.4-6.5-8.1v-4.9L10 2.25Z" />
      <path d="m7.25 10.25 1.85 1.9 3.65-4.1" />
    </svg>
  );
}

export function SealBrokenIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M10 2.25 16.5 4.75v4.9c0 3.7-2.6 6.85-6.5 8.1-3.9-1.25-6.5-4.4-6.5-8.1v-4.9L10 2.25Z" />
      <path d="m7.75 7.75 4.5 4.5M12.25 7.75l-4.5 4.5" />
    </svg>
  );
}

export function ClockAlertIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <circle cx="10" cy="10" r="7.25" />
      <path d="M10 6.25V10l2.75 1.75" />
    </svg>
  );
}

export function CopyIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <rect x="7" y="7" width="9.5" height="9.5" rx="1" />
      <path d="M13 7V4.5a1 1 0 0 0-1-1H4.5a1 1 0 0 0-1 1V12a1 1 0 0 0 1 1H7" />
    </svg>
  );
}

export function CheckMarkIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="m4.25 10.5 3.6 3.75 7.9-8.5" />
    </svg>
  );
}

export function EyeIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M2.25 10s2.8-4.75 7.75-4.75S17.75 10 17.75 10s-2.8 4.75-7.75 4.75S2.25 10 2.25 10Z" />
      <circle cx="10" cy="10" r="2" />
    </svg>
  );
}

export function EyeOffIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M3 3l14 14" />
      <path d="M8.5 5.4A8.7 8.7 0 0 1 10 5.25c4.95 0 7.75 4.75 7.75 4.75a13.4 13.4 0 0 1-2.5 3.05" />
      <path d="M5.2 6.95A13.1 13.1 0 0 0 2.25 10s2.8 4.75 7.75 4.75c1.1 0 2.1-.22 3-.6" />
    </svg>
  );
}

export function SunIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <circle cx="10" cy="10" r="3.25" />
      <path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M15.3 4.7l-1.4 1.4M6.1 13.9l-1.4 1.4" />
    </svg>
  );
}

export function MoonIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M16.25 12.1A6.5 6.5 0 0 1 7.9 3.75a6.75 6.75 0 1 0 8.35 8.35Z" />
    </svg>
  );
}

export function RefreshIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M16.25 9.75a6.25 6.25 0 1 1-1.6-4.2" />
      <path d="M16.25 3.75v2.75h-2.75" />
    </svg>
  );
}

export function TrashIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M3.75 5.75h12.5M7.5 5.75V4h5v1.75M5.5 5.75l.75 10.75h7.5l.75-10.75" />
    </svg>
  );
}

export function InspectIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <circle cx="9" cy="9" r="5.25" />
      <path d="m13 13 4 4" />
    </svg>
  );
}

export function ChecklistIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M3.5 5.5 5 7l2.5-2.75M10 6h6.5M3.5 10.5 5 12l2.5-2.75M10 11h6.5M3.5 15.5 5 17l2.5-2.75M10 16h6.5" />
    </svg>
  );
}

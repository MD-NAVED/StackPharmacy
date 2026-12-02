/**
 * Bespoke dual-tone navigation SVG icons for StackPharmacy.
 * 24x24 grid, 1.85px rounded stroke + subtle 0.16 opacity accent fill.
 */
function Svg({ size = 20, children }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      {children}
    </svg>
  );
}

export function NavDashboardIcon({ size }) {
  return (
    <Svg size={size}>
      <rect x="3" y="3" width="8" height="9" rx="2.2" fill="currentColor" fillOpacity="0.16" />
      <rect x="13" y="3" width="8" height="5" rx="2" />
      <rect x="13" y="10" width="8" height="11" rx="2.2" fill="currentColor" fillOpacity="0.16" />
      <rect x="3" y="14" width="8" height="7" rx="2" />
    </Svg>
  );
}

export function NavBillingIcon({ size }) {
  return (
    <Svg size={size}>
      <path d="M5 4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v17l-2.5-1.6L14 21l-2-1.6L10 21l-2.5-1.6L5 21V4z" fill="currentColor" fillOpacity="0.14" />
      <path d="M9 7.5h6M9 11h4M15.5 14l-2.8 2.8-1.4-1.4" />
    </Svg>
  );
}

export function NavKhataIcon({ size }) {
  return (
    <Svg size={size}>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 19 21H6.5A2.5 2.5 0 0 1 4 18.5v-13z" fill="currentColor" fillOpacity="0.14" />
      <path d="M8 3v18" />
      <path d="M12 8h5M12 11.5h3.5M14.5 14.5l-2 2.5h3" />
    </Svg>
  );
}

export function NavMedicineIcon({ size }) {
  return (
    <Svg size={size}>
      <path d="M10.5 20.5a4.95 4.95 0 0 1-7-7l9-9a4.95 4.95 0 0 1 7 7l-9 9z" fill="currentColor" fillOpacity="0.14" />
      <path d="M8.5 8.5l7 7" />
      <path d="M13 6.5l1.5 1.5" />
    </Svg>
  );
}

export function NavCompanyIcon({ size }) {
  return (
    <Svg size={size}>
      <rect x="3.5" y="7" width="9" height="14" rx="1.8" fill="currentColor" fillOpacity="0.15" />
      <path d="M12.5 11h6a2 2 0 0 1 2 2v8H3.5" />
      <path d="M6.5 3.5h3v3.5h-3zM6.5 11h2.5M6.5 14.5h2.5M15.5 15h2" />
    </Svg>
  );
}

export function NavPurchaseIcon({ size }) {
  return (
    <Svg size={size}>
      <path d="M4 8.5L12 4l8 4.5v7L12 20l-8-4.5v-7z" fill="currentColor" fillOpacity="0.15" />
      <path d="M12 12v8M12 12l8-3.5M12 12L4 8.5M16 6.2L8 10.7" />
    </Svg>
  );
}

export function NavScanIcon({ size }) {
  return (
    <Svg size={size}>
      <path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16" />
      <rect x="7.5" y="7.5" width="9" height="9" rx="1.5" fill="currentColor" fillOpacity="0.16" stroke="none" />
      <path d="M7 12h10" />
    </Svg>
  );
}

export function NavAlertsIcon({ size }) {
  return (
    <Svg size={size}>
      <path d="M6.5 15.5c1-1.2 1.5-2.8 1.5-5a4 4 0 0 1 8 0c0 2.2.5 3.8 1.5 5H6.5z" fill="currentColor" fillOpacity="0.16" />
      <path d="M5 15.5h14" />
      <path d="M10.2 19a2 2 0 0 0 3.6 0" />
      <path d="M12 4.5v2" />
    </Svg>
  );
}

export function NavReportsIcon({ size }) {
  return (
    <Svg size={size}>
      <rect x="4" y="12" width="3.5" height="8" rx="1.2" fill="currentColor" fillOpacity="0.18" />
      <rect x="10.2" y="8" width="3.5" height="12" rx="1.2" fill="currentColor" fillOpacity="0.18" />
      <rect x="16.5" y="4" width="3.5" height="16" rx="1.2" fill="currentColor" fillOpacity="0.18" />
    </Svg>
  );
}

export function NavSettingsIcon({ size }) {
  return (
    <Svg size={size}>
      <circle cx="12" cy="12" r="3.2" fill="currentColor" fillOpacity="0.18" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </Svg>
  );
}

export function NavSubscriptionIcon({ size }) {
  return (
    <Svg size={size}>
      <path d="M6.5 4h11l3 5.2L12 20 3.5 9.2 6.5 4z" fill="currentColor" fillOpacity="0.16" />
      <path d="M3.5 9.2h17M12 4l-2.5 5.2L12 20l2.5-10.8L12 4z" />
    </Svg>
  );
}

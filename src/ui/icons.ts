export type IconName =
  | "trace"
  | "memory"
  | "skills"
  | "todos"
  | "orbit"
  | "settings"
  | "translate"
  | "pin"
  | "live"
  | "branch"
  | "folder"
  | "globe"
  | "user"
  | "shield"
  | "spark"
  | "promote"
  | "demote"
  | "fork"
  | "copy"
  | "send"
  | "refresh"
  | "search"
  | "bookmark"
  | "sync"
  | "archive"
  | "check"
  | "trash"
  | "edit"
  | "external"
  | "download"
  | "upload"
  | "book"
  | "sliders"
  | "radar"
  | "terminal"
  | "brain"
  | "layers"
  | "journal"
  | "calendar"
  | "code"
  | "chevron"
  | "sun"
  | "moon"
  | "monitor"
  | "plus"
  | "file"
  | "rules"
  | "arrowRight"
  | "x"
  | "eye";

interface IconPalette {
  color: string;
  body: string;
}

const ICONS: Record<IconName, IconPalette> = {
  trace: {
    color: "#0284C7",
    body: `<rect x="3" y="4" width="18" height="16" rx="4" fill="currentColor" fill-opacity="0.14" stroke="none"/><path d="M3 12h4l3-6 4 12 3-6h4"/>`,
  },
  memory: {
    color: "#7C3AED",
    body: `<path d="M12 3a5 5 0 0 0-5 5c0 .7.15 1.37.42 1.97A4.5 4.5 0 0 0 5.5 18a4.5 4.5 0 0 0 4.5 4.5h4a4.5 4.5 0 0 0 4.5-4.5 4.5 4.5 0 0 0-1.92-8.03A5 5 0 0 0 12 3Z" fill="currentColor" fill-opacity="0.16"/><path d="M12 3v19"/>`,
  },
  skills: {
    color: "#D97706",
    body: `<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z" fill="currentColor" fill-opacity="0.16"/>`,
  },
  todos: {
    color: "#059669",
    body: `<rect x="3" y="4" width="18" height="16" rx="4" fill="currentColor" fill-opacity="0.14"/><path d="m8 11.5 2.7 2.7L16.5 8.5"/>`,
  },
  orbit: {
    color: "#6366F1",
    body: `<circle cx="12" cy="12" r="3" fill="#0284C7" fill-opacity="0.35" stroke="#0284C7"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(-28 12 12)" stroke="#6366F1"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(28 12 12)" stroke="#10B981"/>`,
  },
  settings: {
    color: "#E11D48",
    body: `<circle cx="12" cy="12" r="3" fill="currentColor" fill-opacity="0.2"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0A1.65 1.65 0 0 0 10 3.09V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>`,
  },
  translate: {
    color: "#0284C7",
    body: `<rect x="2" y="3" width="20" height="18" rx="4" fill="currentColor" fill-opacity="0.08" stroke="none"/><path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h11"/><path d="M7 2h1"/><path d="m21 21-4.5-9-4.5 9" stroke="#7C3AED"/><path d="M13.5 18h6" stroke="#7C3AED"/>`,
  },
  pin: {
    color: "#059669",
    body: `<path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1Z" fill="currentColor" fill-opacity="0.18"/><path d="M12 17v5"/>`,
  },
  live: {
    color: "#10B981",
    body: `<circle cx="12" cy="12" r="3" fill="currentColor"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4" opacity="0.8"/><path d="M16.2 7.8a6 6 0 0 1 0 8.4" opacity="0.8"/><path d="M4.9 4.9a10 10 0 0 0 0 14.2" opacity="0.45"/><path d="M19.1 4.9a10 10 0 0 1 0 14.2" opacity="0.45"/>`,
  },
  branch: {
    color: "#10B981",
    body: `<line x1="6" y1="3" x2="6" y2="15"/><circle cx="18" cy="6" r="3" fill="currentColor" fill-opacity="0.2"/><circle cx="6" cy="18" r="3" fill="currentColor" fill-opacity="0.2"/><path d="M18 9a9 9 0 0 1-9 9"/>`,
  },
  folder: {
    color: "#D97706",
    body: `<path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9l-2-3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" fill="currentColor" fill-opacity="0.16"/>`,
  },
  globe: {
    color: "#0284C7",
    body: `<circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity="0.14"/><path d="M3.6 9h16.8"/><path d="M3.6 15h16.8"/><path d="M12 3a14 14 0 0 1 0 18"/><path d="M12 3a14 14 0 0 0 0 18"/>`,
  },
  user: {
    color: "#7C3AED",
    body: `<circle cx="12" cy="8" r="4" fill="currentColor" fill-opacity="0.2"/><path d="M5 20a7 7 0 0 1 14 0" fill="currentColor" fill-opacity="0.1"/>`,
  },
  shield: {
    color: "#059669",
    body: `<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" fill="currentColor" fill-opacity="0.16"/><path d="m9 12 2 2 4-4"/>`,
  },
  spark: {
    color: "#F59E0B",
    body: `<path d="m12 3-1.9 5.8L4.5 10.7l5.6 1.9L12 18.5l1.9-5.9 5.6-1.9-5.6-1.9Z" fill="currentColor" fill-opacity="0.24"/>`,
  },
  promote: {
    color: "#0284C7",
    body: `<circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity="0.12" stroke="none"/><path d="M12 18V6"/><path d="m6 11 6-6 6 6"/>`,
  },
  demote: {
    color: "#D97706",
    body: `<circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity="0.12" stroke="none"/><path d="M12 6v12"/><path d="m18 13-6 6-6-6"/>`,
  },
  fork: {
    color: "#7C3AED",
    body: `<circle cx="12" cy="18" r="3" fill="currentColor" fill-opacity="0.2"/><circle cx="6" cy="6" r="3" fill="currentColor" fill-opacity="0.2"/><circle cx="18" cy="6" r="3" fill="currentColor" fill-opacity="0.2"/><path d="M18 9v2a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9"/><path d="M12 13v2"/>`,
  },
  copy: {
    color: "#64748B",
    body: `<rect x="9" y="9" width="13" height="13" rx="2" fill="currentColor" fill-opacity="0.12"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>`,
  },
  send: {
    color: "#0284C7",
    body: `<path d="m22 2-7 20-4-9-9-4Z" fill="currentColor" fill-opacity="0.18"/><path d="M22 2 11 13"/>`,
  },
  refresh: {
    color: "#0284C7",
    body: `<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>`,
  },
  search: {
    color: "#64748B",
    body: `<circle cx="11" cy="11" r="7" fill="currentColor" fill-opacity="0.1"/><path d="m21 21-4.3-4.3"/>`,
  },
  bookmark: {
    color: "#F59E0B",
    body: `<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z" fill="currentColor" fill-opacity="0.2"/>`,
  },
  sync: {
    color: "#0D9488",
    body: `<path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>`,
  },
  archive: {
    color: "#64748B",
    body: `<rect x="2" y="4" width="20" height="5" rx="1.5" fill="currentColor" fill-opacity="0.16"/><path d="M4 9v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9"/><path d="M10 13h4"/>`,
  },
  check: {
    color: "#059669",
    body: `<circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity="0.14" stroke="none"/><path d="M18 7 9.5 16.5 6 13"/>`,
  },
  trash: {
    color: "#E11D48",
    body: `<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" fill="currentColor" fill-opacity="0.12"/>`,
  },
  edit: {
    color: "#6366F1",
    body: `<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" fill="currentColor" fill-opacity="0.16"/>`,
  },
  external: {
    color: "#0284C7",
    body: `<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>`,
  },
  download: {
    color: "#0284C7",
    body: `<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>`,
  },
  upload: {
    color: "#059669",
    body: `<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>`,
  },
  book: {
    color: "#6366F1",
    body: `<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" fill="currentColor" fill-opacity="0.14"/>`,
  },
  sliders: {
    color: "#E11D48",
    body: `<line x1="4" y1="6" x2="20" y2="6"/><circle cx="9" cy="6" r="2.2" fill="currentColor"/><line x1="4" y1="12" x2="20" y2="12"/><circle cx="15" cy="12" r="2.2" fill="currentColor"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="11" cy="18" r="2.2" fill="currentColor"/>`,
  },
  radar: {
    color: "#E11D48",
    body: `<circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity="0.12"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12 18.4 5.6"/>`,
  },
  terminal: {
    color: "#D97706",
    body: `<rect x="2" y="4" width="20" height="16" rx="3" fill="currentColor" fill-opacity="0.12" stroke="none"/><polyline points="4 17 10 11 4 5"/><line x1="12" y1="18" x2="20" y2="18"/>`,
  },
  brain: {
    color: "#7C3AED",
    body: `<circle cx="12" cy="12" r="4" fill="currentColor" fill-opacity="0.2"/><path d="M12 3v3"/><path d="M12 18v3"/><path d="m4.9 4.9 2.1 2.1"/><path d="m17 17 2.1 2.1"/><path d="M3 12h3"/><path d="M18 12h3"/>`,
  },
  layers: {
    color: "#6366F1",
    body: `<polygon points="12 2 2 7 12 12 22 7 12 2" fill="currentColor" fill-opacity="0.18"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>`,
  },
  journal: {
    color: "#0891B2",
    body: `<rect x="4" y="3" width="16" height="18" rx="3" fill="currentColor" fill-opacity="0.14"/><path d="M8 8h8"/><path d="M8 12h8"/><path d="M8 16h5"/>`,
  },
  calendar: {
    color: "#0284C7",
    body: `<rect x="3" y="4" width="18" height="17" rx="3" fill="currentColor" fill-opacity="0.14"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 9h18"/>`,
  },
  code: {
    color: "#7C3AED",
    body: `<polyline points="8 7 3 12 8 17"/><polyline points="16 7 21 12 16 17"/><line x1="14" y1="5" x2="10" y2="19" stroke="#0284C7"/>`,
  },
  chevron: {
    color: "#64748B",
    body: `<polyline points="6 9 12 15 18 9"/>`,
  },
  sun: {
    color: "#F59E0B",
    body: `<circle cx="12" cy="12" r="4" fill="currentColor" fill-opacity="0.24"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>`,
  },
  moon: {
    color: "#818CF8",
    body: `<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" fill="currentColor" fill-opacity="0.2"/>`,
  },
  monitor: {
    color: "#64748B",
    body: `<rect x="2" y="3" width="20" height="14" rx="2" fill="currentColor" fill-opacity="0.12"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>`,
  },
  plus: {
    color: "#059669",
    body: `<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>`,
  },
  file: {
    color: "#64748B",
    body: `<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" fill="currentColor" fill-opacity="0.12"/><polyline points="14 2 14 8 20 8"/>`,
  },
  rules: {
    color: "#0891B2",
    body: `<rect x="4" y="3" width="16" height="18" rx="3" fill="currentColor" fill-opacity="0.14"/><path d="M8 8h8"/><path d="m8 12 2 2 4-4"/><path d="M8 17h6"/>`,
  },
  arrowRight: {
    color: "#64748B",
    body: `<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>`,
  },
  x: {
    color: "#64748B",
    body: `<path d="M18 6 6 18"/><path d="m6 6 12 12"/>`,
  },
  eye: {
    color: "#0284C7",
    body: `<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" fill="currentColor" fill-opacity="0.12"/><circle cx="12" cy="12" r="3"/>`,
  },
};

export function icon(name: IconName, size = 14, cls = "", customColor?: string): string {
  const def = ICONS[name] || ICONS.spark;
  const col = customColor || def.color;
  return `<svg class="svg-ico ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:${col}" aria-hidden="true">${def.body}</svg>`;
}

export function tabBadgeIcon(
  tab: "trace" | "skills" | "memory" | "todos" | "settings",
): string {
  const map: Record<typeof tab, { ico: IconName; cls: string }> = {
    trace: { ico: "trace", cls: "squircle-sky" },
    skills: { ico: "skills", cls: "squircle-amber" },
    memory: { ico: "memory", cls: "squircle-violet" },
    todos: { ico: "todos", cls: "squircle-emerald" },
    settings: { ico: "settings", cls: "squircle-rose" },
  };
  const cfg = map[tab];
  return `<span class="tab-squircle ${cfg.cls}">${icon(cfg.ico, 13)}</span>`;
}

export function brandLogoSvg(size = 24): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 128 128" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="ui-orb-bg" x1="8" y1="8" x2="120" y2="120" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#0F172A"/><stop offset="100%" stop-color="#1E1B4B"/>
      </linearGradient>
    </defs>
    <rect x="6" y="6" width="116" height="116" rx="30" fill="url(#ui-orb-bg)" stroke="#38BDF8" stroke-opacity="0.4" stroke-width="3"/>
    <ellipse cx="64" cy="64" rx="42" ry="17" transform="rotate(-28 64 64)" stroke="#38BDF8" stroke-width="4.4"/>
    <ellipse cx="64" cy="64" rx="42" ry="17" transform="rotate(28 64 64)" stroke="#34D399" stroke-width="4.4"/>
    <polygon points="64,37 86,50 86,78 64,91 42,78 42,50" fill="#0F172A" stroke="#818CF8" stroke-width="3.6" stroke-linejoin="round"/>
    <circle cx="64" cy="64" r="7.5" fill="#F8FAFC"/>
  </svg>`;
}

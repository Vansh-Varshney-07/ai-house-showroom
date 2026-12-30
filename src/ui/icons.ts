const i=(d:string,extra='')=>`<svg class="ic" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extra}>${d}</svg>`;
export const ICON={
 sun:i('<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>'),
 golden:i('<path d="M3 18.5h18M6.2 18.5a5.8 5.8 0 0 1 11.6 0M12 5.2v3M4.6 9.6l1.9 1.6M19.4 9.6l-1.9 1.6"/>'),
 moon:i('<path d="M20 14.2A8.3 8.3 0 1 1 9.8 4a6.6 6.6 0 0 0 10.2 10.2Z"/>'),
 door:i('<path d="M5 21V4.2L14.5 3v18M14.5 5H19v16M3 21h18"/><circle cx="11.6" cy="12.4" r=".9" fill="currentColor"/>'),
 wall:i('<path d="M4 20V8l8-4 8 4v12M4 20h16M12 4v16"/>'),
 walk:i('<circle cx="13" cy="4.2" r="1.8"/><path d="M9.2 21.2l2.3-5.6-2.6-2.4 1.2-5.2 3.6.4 1.8 2.9 2.8 1M10.1 8 7 10.2l-.5 3M13.2 15l2 2.4.9 3.8"/>'),
 orbit:i('<ellipse cx="12" cy="12" rx="9.4" ry="4"/><ellipse cx="12" cy="12" rx="4" ry="9.4"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/>'),
 photo:i('<path d="M3.5 7.8h3.4L8.6 5h6.8l1.7 2.8h3.4v11.4h-17Z"/><circle cx="12" cy="13" r="3.7"/>'),
 more:i('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
 prev:i('<path d="M6 5v14"/><path d="M19 5.5v13L9 12Z" fill="currentColor"/>'),next:i('<path d="M18 5v14"/><path d="M5 5.5v13L15 12Z" fill="currentColor"/>'),
 play:i('<path d="M7 4.8v14.4L19 12Z" fill="currentColor"/>'),pause:i('<path d="M8 5v14M16 5v14" stroke-width="3.2"/>'),
 loop:i('<path d="M4 11V9.5A3.5 3.5 0 0 1 7.5 6H19l-3-3M20 13v1.5a3.5 3.5 0 0 1-3.5 3.5H5l3 3"/>'),
 curtain:i('<path d="M3 4h18M5 4c0 6 1 11-1 16h4c1.4-5 1-10 1-16M19 4c0 6-1 11 1 16h-4c-1.4-5-1-10-1-16"/>'),
 lamp:i('<path d="M8 3.5h8l3 8H5ZM12 11.5V20M8 20.5h8"/>'),plan:i('<path d="M3.5 3.5h17v17h-17ZM3.5 11h7.5M11 3.5v4M11 14.5v6M11 11v.6M15.5 11h5"/>'),
 swatch:i('<path d="M4 4h6v13a3 3 0 0 1-6 0ZM10 8.6l4-4 4.3 4.3-8.6 8.8M12.4 20H20v-6h-1.6"/>'),shot:i('<path d="M4 15v4.5h16V15M12 4v11M7.5 10.8 12 15.2l4.5-4.4"/>'),
 vr:i('<path d="M3 7.5h18v9.5h-6l-3-3-3 3H3Z"/><circle cx="7.8" cy="12" r="1.4"/><circle cx="16.2" cy="12" r="1.4"/>'),keys:i('<path d="M3 6h18v12H3ZM7 10h.01M11 10h.01M15 10h.01M8 14h8"/>')};

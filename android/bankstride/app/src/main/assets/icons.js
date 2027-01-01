'use strict';
const shapes={
  Home:'M3 11 12 3l9 8v9q0 1-1 1h-5v-7H9v7H4q-1 0-1-1Z',
  Roadmap:'M3 6 9 3l6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',
  Practice:'M3 10v4m3-7v10m12-10v10m3-7v4M6 12h12M3 9h3m-3 6h3m12-6h3m-3 6h3',
  Vault:'M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1m3 16v2m10-2v2M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0M12 8v2m-4 2h2m4 0h2',
  Analytics:'M4 20V10m8 10V4m8 16v-7',
  moon:'M20.8 14.1A9.2 9.2 0 0 1 9.9 3.2 9.2 9.2 0 1 0 20.8 14.1Z',
  sun:'M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  timer:'M4 14a8 8 0 1 0 16 0 8 8 0 1 0-16 0M10 2h4m-2 0v3m6 3 2-2m-8 8 3-4',
  clock:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0m9-5v5l3 2',
  calendar:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2M7 3v4m10-4v4M3 10h18M8 14h.5m3.5 0h.5m3.5 0h.5M8 17h.5m3.5 0h.5',
  layers:'m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
  book:'M2 5q5-2 10 1 5-3 10-1v14q-5-2-10 1-5-3-10-1ZM12 6v14',
  example:'M19 13v7H4V5h8M10 15l1-4 8-8 3 3-8 8zM17 5l3 3',
  flash:'M13 2 4 14h7l-1 8 10-12h-8z',
  repeat:'M3 11A9 9 0 1 1 6 19M3 5v6h6M12 8v5l3 2',
  check:'M4 12l5 5L20 6',close:'M6 6l12 12M6 18 18 6',play:'M6 4v16l14-8z',
  right:'m9 6 6 6-6 6',left:'m15 6-6 6 6 6',down:'m6 9 6 6 6-6',
  mark:'M6 3h12v18l-6-4-6 4Z', lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2',
  target:'M21 11a9 9 0 1 1-8-8M16.5 11a4.5 4.5 0 1 1-3.5-3.5M12 12l5-5V4l3-2v3h3l-3 2h-3',
  search:'M2.5 10.5a8 8 0 1 0 16 0 8 8 0 1 0-16 0M16 16l5 5',
  notebook:'M5 3h14v18H5zM3 8h4M3 12h4M3 16h4m3-8h5m-5 4h4',
  cap:'M2 8l10-5 10 5-10 5zM6 10v6q6 5 12 0v-6m4-2v7',
  star:'m12 2 3 6.7 7 .8-5.1 5 1.3 7-6.2-3.4-6.2 3.4 1.3-7-5.1-5 7-.8z',
  rows:'M4 4h16v16H4zM4 9h16M4 14h16M10 4v16',
  pause:'M7 5v14M17 5v14',
  tune:'M3 7h11m4 0h3M3 17h3m4 0h11M14 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M6 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  lang:'M2 6h13M8 3v3m4 0Q10 15 3 17M5 9q2 4 6 6m1 6 5-12 5 12m-8-4h6',
  audio:'M3 8h4l5-4v16l-5-4H3zm13 1q3 3 0 6m3-9q6 6 0 12',
  flag:'M5 21V4q4-2 8 0t7 0v10q-4 2-7 0t-8 0'
};
function icon(k,size=21,fill=false){return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" fill="${fill?'currentColor':'none'}" stroke-width="${k==='Analytics'?2.8:1.9}" stroke-linecap="round" stroke-linejoin="round"><path d="${shapes[k]}"/></svg>`}
const flame=`<svg class="fire" width="30" height="34" viewBox="0 0 30 36" aria-hidden="true"><defs><linearGradient id="fire" x2=".2" y2="1"><stop stop-color="#ff454c"/><stop offset="1" stop-color="#ff902a"/></linearGradient></defs><path fill="url(#fire)" d="M16 1C18 10 3 14 8 21 5 20 4 17 4 15-4 25 5 35 15 35 28 35 32 21 25 12 25 16 23 17 22 18 25 10 20 5 16 1Z"/><path fill="#ffdb62" d="M15 34c-11-2-3-12 1-15 0 6 6 6 4 12q-2 3-5 3"/></svg>`;
const bolt=`<svg viewBox="0 0 180 170" aria-hidden="true"><defs><linearGradient id="bolt" x2=".5" y2="1"><stop stop-color="#fff9ad"/><stop offset=".38" stop-color="#ffda26"/><stop offset="1" stop-color="#ff9419"/></linearGradient><linearGradient id="rim" y2="1" x2="0"><stop stop-color="#ffad18"/><stop offset="1" stop-color="#f85c0d"/></linearGradient></defs><g fill="none" stroke="#b595ff" stroke-linecap="round"><path d="M19 115Q86 111 158 35M35 133Q115 119 166 66" opacity=".6" stroke-width="3"/><ellipse cx="94" cy="88" rx="87" ry="32" transform="rotate(-32 94 88)" stroke-width="1.8"/></g><g fill="#9260f8"><path d="m42 38 3 9 9 3-9 3-3 9-3-9-9-3 9-3zM144 97l3 10 9 3-9 3-3 10-3-10-9-3 9-3z"/><circle cx="130" cy="38" r="3"/><circle cx="38" cy="96" r="3"/></g><path fill="url(#rim)" stroke="url(#rim)" stroke-width="11" stroke-linejoin="round" d="m94 30 35-6 6 8-32 46 25-6 7 8-68 71-6-5 22-51-31 6-8-7z"/><path fill="url(#bolt)" stroke="#ffcf31" stroke-width="10" stroke-linejoin="round" d="m88 29 40-6-36 55 36-6-68 72 23-56-39 6z"/><path fill="url(#bolt)" d="m88 29 40-6-36 55 36-6-68 72 23-56-39 6z"/><path stroke="#fff7ac" stroke-width="4" fill="none" stroke-linecap="round" d="m49 87 39-60 34-6M70 126l15-37"/></svg>`;


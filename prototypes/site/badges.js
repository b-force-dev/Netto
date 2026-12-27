// Kleine voorwerpen uit de vier spelvormen. De schaduwrand blijft op mobiel leesbaar.
const badges = {
  library: `
    <g transform="rotate(-13 48 48)">
      <rect x="12" y="12" width="56" height="66" rx="12" fill="#192878"/>
      <rect x="12" y="8" width="56" height="65" rx="12" fill="#78ccff"/>
      <rect x="17" y="12" width="46" height="56" rx="9" fill="#388aff"/>
    </g>
    <g transform="rotate(10 54 49)">
      <rect x="23" y="16" width="58" height="69" rx="12" fill="#cf7a13"/>
      <rect x="23" y="11" width="58" height="69" rx="12" fill="#ffda43"/>
      <path d="M29 33V23a6 6 0 0 1 6-6h28" fill="none" stroke="#fff194" stroke-width="4" stroke-linecap="round"/>
      <path d="M37 38c0-17 30-17 30 0 0 11-11 10-11 18h-10c0-13 10-12 10-18 0-5-8-5-8 0Z" fill="#20246f"/>
      <circle cx="51" cy="65" r="5.6" fill="#20246f"/>
    </g>`,
  connection: `
    <g transform="rotate(39 48 48)" fill="none" stroke-width="12">
      <rect x="32" y="41" width="32" height="50" rx="16" stroke="#178fbc"/>
      <rect x="32" y="37" width="32" height="50" rx="16" stroke="#67fff2"/>
      <rect x="32" y="11" width="32" height="50" rx="16" stroke="#cb722a"/>
      <rect x="32" y="7" width="32" height="50" rx="16" stroke="#ffda49"/>
      <path d="M32 58v-5q0-12 11-15" stroke="#67fff2"/>
      <path d="M28 66V52q0-14 14-18M28 31v-9q0-15 17-18" stroke="#fff" stroke-opacity=".65" stroke-width="3" stroke-linecap="round"/>
    </g>`,
  race: `
    <g transform="rotate(12 48 48)">
      <path d="M49 10v12m24 8 6-8M25 29l-7-8" stroke="#24205e" stroke-width="10"/>
      <rect x="36" y="2" width="26" height="12" rx="4" fill="#ffc346"/>
      <rect x="36" y="2" width="26" height="8" rx="4" fill="#fff099"/>
      <circle cx="49" cy="57" r="37" fill="#b94318"/>
      <circle cx="49" cy="52" r="37" fill="#ffcf39"/>
      <circle cx="49" cy="52" r="29" fill="#33215d"/>
      <circle cx="49" cy="53.5" r="26.5" fill="#fffbed"/>
      <path d="M49 53V28a25 25 0 0 1 22 13Z" fill="#ff8e72"/>
      <path d="M49 32v-3m0 48v-3m20-21h3m-46 0h3" stroke="#34265a" stroke-width="4" stroke-linecap="round"/>
      <path d="m49 53 12-17" stroke="#d33827" stroke-width="5" stroke-linecap="round"/><circle cx="49" cy="53" r="6" fill="#382166"/>
    </g>`,
  live: `
    <g transform="rotate(-10 34 46)">
      <rect x="10" y="22" width="47" height="64" rx="18" fill="#a25e31"/><rect x="10" y="17" width="47" height="64" rx="18" fill="#ffb331"/>
      <circle cx="33" cy="32" r="22" fill="#ffc435"/><circle cx="33" cy="29" r="21" fill="#ffe573"/>
      <path d="M28 27v6m12-6v6" stroke="#62274e" stroke-width="5" stroke-linecap="round"/>
      <path d="M17 25q3-10 15-12" fill="none" stroke="#fff4b7" stroke-width="4" stroke-linecap="round"/>
    </g>
    <g transform="rotate(10 62 60)">
      <rect x="42" y="39" width="43" height="52" rx="17" fill="#7751c7"/><rect x="42" y="34" width="43" height="52" rx="17" fill="#a99aff"/>
      <circle cx="64" cy="45" r="21" fill="#aea0ff"/><circle cx="64" cy="42" r="20" fill="#e1dcff"/>
      <path d="M57 39v6m12-6v6" stroke="#342966" stroke-width="5" stroke-linecap="round"/>
      <path d="M48 38q3-9 13-11" fill="none" stroke="white" stroke-width="4" stroke-linecap="round"/>
    </g>`,
};
export const badge = mode => `<svg class="badge" viewBox="0 0 96 96" aria-hidden="true">${badges[mode]}</svg>`;

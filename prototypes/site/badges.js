// Eén lijnstijl voor de spelkeuze en de wedstrijdschermen.
const symbols = {
  library: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.8"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.8"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.8"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.8"/>',
  connection: '<path d="M10 14a4.8 4.8 0 0 1 0-6.8l3.3-3.3a4.8 4.8 0 0 1 6.8 6.8l-1.6 1.6m-13 0-1.6 1.6a4.8 4.8 0 0 0 6.8 6.8l3.3-3.3a4.8 4.8 0 0 0 0-6.8" transform="translate(0 -.3)"/>',
  race: '<circle cx="12" cy="13.6" r="8.2"/><path d="M9.8 2h4.4M12 2v3.2m6.3 2.4L20 6m-8 7.6 3.2-3.2"/><circle cx="12" cy="13.6" r=".75" fill="currentColor"/>',
  chain: '<rect x="2.5" y="8" width="6.5" height="8" rx="2"/><rect x="15" y="8" width="6.5" height="8" rx="2"/><path d="M9 12h6"/>',
  live: '<circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M7.6 7.6a6.2 6.2 0 0 0 0 8.8m8.8-8.8a6.2 6.2 0 0 1 0 8.8M4.6 4.6a10.5 10.5 0 0 0 0 14.8M19.4 4.6a10.5 10.5 0 0 1 0 14.8"/>',
};
export const badge = mode => `<span class="badge ${mode}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${symbols[mode]}</svg></span>`;

// Íconos vectoriales finos (trazo 1.8, currentColor) para HUD y botones de los juegos de Sala Esmeralda.
const P = {
  rupee: '<polygon points="12 2.5 19 8 19 16 12 21.5 5 16 5 8" fill="currentColor" fill-opacity="0.22"/><polygon points="12 7 15.5 9.8 15.5 14.2 12 17 8.5 14.2 8.5 9.8"/>',
  redRupee: '<polygon points="12 2 19 7.6 19 16.4 12 22 5 16.4 5 7.6" fill="#DC2626" stroke="#7F1D1D" stroke-width="1.6" stroke-linejoin="round"/><polygon points="12 5.6 16.2 9 16.2 15 12 18.4 7.8 15 7.8 9" fill="#F87171" fill-opacity="0.65" stroke="none"/><polyline points="12 2 12 5.6 16.2 9 19 7.6" fill="none" stroke="#FEE2E2" stroke-width="1.1"/>',
  flag: '<path d="M6 21V4"/><path d="M6 4.5h11l-2.2 3.5L17 11.5H6" fill="currentColor" fill-opacity="0.2"/>',
  bolt: '<polygon points="13 2.5 5 13.5 11 13.5 10 21.5 19 10 13 10 13 2.5" fill="currentColor" fill-opacity="0.2"/>',
  trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0z" fill="currentColor" fill-opacity="0.2"/><path d="M7 6H4.5a2.5 2.5 0 0 0 2.6 3.4M17 6h2.5a2.5 2.5 0 0 1-2.6 3.4"/><path d="M12 14v4M8.5 20.5h7"/>',
  heart: '<path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" fill="currentColor"/>',
  heartOff: '<path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z"/>',
  compass: '<circle cx="12" cy="12" r="8.5"/><polygon points="15.8 8.2 13.6 13.6 8.2 15.8 10.4 10.4" fill="currentColor" fill-opacity="0.25"/>',
  bear: '<circle cx="7" cy="7" r="2.4"/><circle cx="17" cy="7" r="2.4"/><circle cx="12" cy="13" r="7"/><circle cx="12" cy="14.5" r="2.1" fill="currentColor" fill-opacity="0.25"/><path d="M9.6 11.2h.01M14.4 11.2h.01"/>',
  ring: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/>',
  flame: '<path d="M12 21.5c-4 0-6.5-2.8-6.5-6.2 0-3.2 2.4-5 3.4-7.6 1.6 1 2.4 2.4 2.6 3.6 1-1.2 1.5-3 1.2-5.3 3.1 2 5.8 5.2 5.8 9.3 0 3.4-2.5 6.2-6.5 6.2z" fill="currentColor" fill-opacity="0.2"/>',
  burst: '<path d="M12 2.5l2 6 6-2-3 5.5 5.5 3-6 1.5 1 6-5.5-3.5L7 20.5l1-6-6-1.5 5.5-3L4.5 6.5l6 2z" fill="currentColor" fill-opacity="0.2"/>',
  orb: '<circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity="0.15"/><path d="M8 9.5a5 5 0 0 1 4-2.4"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.6"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
  gift: '<rect x="4" y="9" width="16" height="11" rx="1.5" fill="currentColor" fill-opacity="0.18"/><path d="M3.5 9h17M12 9v11"/><path d="M12 9S9.5 3.5 7.5 5.5 9 9 12 9zm0 0s2.5-5.5 4.5-3.5S15 9 12 9z"/>',
  box: '<path d="M3.5 8L12 4l8.5 4v8.5L12 20.5l-8.5-4z" fill="currentColor" fill-opacity="0.15"/><path d="M3.5 8L12 12l8.5-4M12 12v8.5"/>',
  gem: '<polygon points="12 2.5 19 8 19 16 12 21.5 5 16 5 8" fill="currentColor" fill-opacity="0.22"/>',
};

export function ico(name, size = 16) {
  const body = P[name] || P.gem;
  return `<svg class="ico" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

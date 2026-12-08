const paths = {
  feed: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  book: '<path d="M3 4.6c3.4-1 6.3-.2 9 1.8 2.7-2 5.6-2.8 9-1.8v14c-3.4-1-6.3-.2-9 1.6-2.7-1.8-5.6-2.6-9-1.6z"/><path d="M12 6.4v13.4"/>',
  shop: '<path d="M3 10l2-6h14l2 6M4 13v7h16v-7"/><path d="M3 10c0 3.2 4.4 3.2 4.4 0 0 3.2 4.6 3.2 4.6 0 0 3.2 4.6 3.2 4.6 0 0 3.2 4.4 3.2 4.4 0M9 20v-5h6v5"/>',
  yarn: '<circle cx="11" cy="12" r="8.3"/><path d="M4 8c6 1 11 6 13 11M6 5.5c6.3 1.4 11.4 6 13 11M3.5 16l6-5M6 19l7-6M16.5 5.5 20 2M17.8 18.5c3 1 2.7 3.5 5 2"/>',
  folder:
    '<path d="M3 7V5.5A1.5 1.5 0 0 1 4.5 4h5l2 2H20a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 20 20H4.5A1.5 1.5 0 0 1 3 18.5z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  down: '<path d="m7 10 5 5 5-5"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  search: '<circle cx="10.8" cy="10.8" r="7.1"/><path d="m16.1 16.1 4.8 4.8"/>',
  bell: '<path d="M5 16c2-1.8 2-3.4 2-6a5 5 0 0 1 10 0c0 2.6 0 4.2 2 6l1 1.7H4zM10 20.3c1.2 1.2 2.8 1.2 4 0"/>',
  sparkle:
    '<path d="m12.5 3 2.2 6.1 6.3 2.4-6.3 2.1-2.2 6.4-2.3-6.4-6.2-2.1 6.2-2.4zM4 2v4M2 4h4"/>',
  users:
    '<circle cx="9" cy="8" r="3.2"/><path d="M2.5 20v-1.7c0-3.3 3.1-5.4 6.5-5.4s6.5 2.1 6.5 5.4V20M16 5.3c4 .2 4.3 5.2 1 6.2M18 14.2c2.5.8 3.5 2.2 3.5 5"/>',
  fire: '<path d="M13 2c1.3 5-2.3 6.5-.8 10 2.3-1.3 3.5-3.1 3.5-5.3 4 4.5 5.6 8.2 3 12A8 8 0 0 1 4.2 14c.1-3 1.6-5.7 4-7-.4 2.6-.1 4 1.2 4.8C9 7.3 11.7 5.8 13 2z"/>',
  sliders:
    '<path d="M3 6h7m4 0h7M3 12h2m4 0h12M3 18h11m4 0h3"/><circle cx="12" cy="6" r="2"/><circle cx="7" cy="12" r="2"/><circle cx="16" cy="18" r="2"/>',
  more: '<g fill="currentColor" stroke="none"><circle cx="5" cy="12" r="1.65"/><circle cx="12" cy="12" r="1.65"/><circle cx="19" cy="12" r="1.65"/></g>',
  heart:
    '<path d="M20.3 5.9c-2.5-2.6-6.2-1.6-8.3.9-2.1-2.5-5.8-3.5-8.3-.9-2.1 2.1-2.1 5.4.2 7.8L12 21l8.1-7.3c2.3-2.4 2.3-5.7.2-7.8z"/>',
  comment:
    '<path d="M21 11.6a8.5 8.5 0 0 1-8.9 8.6c-1.6 0-3.1-.3-4.4-1.1l-4.8 1.3 1.5-4.6C.9 9.2 5.2 3.3 12 3.3c5.2 0 9 3.4 9 8.3z"/>',
  share:
    '<path d="m14 3 7 6.5-7 6v-4c-5.4 0-9 2.7-11 7.5.1-7.5 4.1-12 11-12z"/>',
  save: '<path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5v17L12 17l-6 4.5z"/>',
  trending: '<path d="m3 17 6-6 4 4 8-9M15 6h6v6"/>',
  hash: '<path d="m10 3-3 18M17 3l-3 18M4 9h17M3 15h17"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  image:
    '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m4 18 5-5 3 3 4.5-6 4 4.5"/>',
  time: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  star: '<path d="m12 2.5 3 6.2 6.7 1-4.8 4.7 1.1 6.6-6-3.1-6 3.1 1.1-6.6-4.8-4.7 6.7-1z"/>',
  leaf: '<path d="M20 3c-1 5.5 1 11-3.6 15C10 23 3 16.8 6 10.8 8.6 5.8 14 6.3 20 3zM3 21l12-12"/>',
  edit: '<path d="m4 16 12-12 4 4L8 20l-5 1zM13 7l4 4"/>',
  link: '<path d="m10 14 4-4M8.5 16.5l-1 1a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0M15.5 7.5l1-1a3.5 3.5 0 1 1 5 5l-4 4a3.5 3.5 0 0 1-5 0"/>',
  video:
    '<rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-3v10l-6-3"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3-7 8-7s8 3 8 7"/>',
  grid: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
};
export const icon = (name, size = 20, cls = "") =>
  `<svg aria-hidden="true" class="icon ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${paths[name] || ""}</svg>`;

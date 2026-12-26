// Icons, avatars, navigation and the tooltip shared by the mockups. The app itself will use lucide-react.
(function () {
  const PATHS = {
    dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    building: '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4M10 10h4M10 14h4M10 18h4"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    briefcase: '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>',
    kanban: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 7v7M12 7v4M16 7v9"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
    email: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    note: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4M10 9H8M16 13H8M16 17H8"/>',
    move: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    calendar: '<path d="M8 2v4M16 2v4M3 10h18"/><rect width="18" height="18" x="3" y="4" rx="2"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    up: '<path d="M7 17 17 7M8 7h9v9"/>',
    down: '<path d="m7 7 10 10M17 8v9H8"/>',
    wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  };
  const icon = (name, size = 18) =>
    `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${PATHS[name]}</svg>`;

  // A name always gets the same colour. Raspberry is left out because it means an alert.
  const TINTS = [["#CFF5E9", "#036B50"], ["#FFEDC2", "#7A4F00"], ["#FDDDD3", "#9A3A18"], ["#D2EBF3", "#0A5A76"], ["#DDE5E8", "#073B4C"]];
  const hash = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  function avatar(name, { size = 32, square = false } = {}) {
    const [bg, ink] = TINTS[hash(name) % TINTS.length];
    const words = name.replace(/ and /, " ").split(" ");
    const initials = words[0][0] + (words[1] ? words[1][0] : "");
    return `<span class="av" title="${name}" style="width:${size}px;height:${size}px;font-size:${Math.round(size * .38)}px;background:${bg};color:${ink};border-radius:${square ? Math.round(size * .28) + "px" : "50%"}">${initials}</span>`;
  }

  const logo = (bg, fg, dot) => `<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
    <rect width="34" height="34" rx="10" fill="${bg}"/>
    <path d="M9 18.5 14.5 24 25 11" fill="none" stroke="${fg}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="10.5" cy="10.5" r="2.6" fill="${dot}"/></svg>`;

  const ITEMS = [["Dashboard", "dashboard"], ["Organizations", "building"], ["Contacts", "users"], ["Deals", "briefcase"], ["Pipeline", "kanban"]];
  const nav = (variant, active) => ITEMS.map(([label, name]) => {
    const href = label === "Dashboard" || label === "Pipeline" ? ` href="${variant}-${label.toLowerCase()}.html"` : ' href="#"';
    return `<a class="${label === active ? "on" : ""}"${href}>${icon(name, 19)}<span>${label}</span></a>`;
  }).join("");

  document.addEventListener("mousemove", e => {
    let tip = document.getElementById("tip");
    if (!tip) { tip = Object.assign(document.createElement("div"), { id: "tip" }); document.body.append(tip); }
    const target = e.target.closest("[data-tip]");
    tip.style.opacity = target ? 1 : 0;
    if (!target) return;
    tip.textContent = target.getAttribute("data-tip");
    tip.style.left = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8) + "px";
    tip.style.top = e.clientY - 36 + "px";
  });

  // A probability ring.
  const ring = (pct, color, size = 22, width = 3.5, track = "#E3EAEC") => {
    const r = (size - width) / 2, c = 2 * Math.PI * r;
    return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${track}" stroke-width="${width}"/>
      ${pct ? `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="${pct < 100 ? "round" : "butt"}" stroke-dasharray="${c * pct / 100} ${c}" transform="rotate(-90 ${size / 2} ${size / 2})"/>` : ""}</svg>`;
  };

  window.UI = { icon, avatar, logo, nav, ring };
})();

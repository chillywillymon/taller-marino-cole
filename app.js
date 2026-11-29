/* La Gran Carrera del Mar — cuento interactivo (sin dependencias, funciona offline) */
(function () {
  "use strict";

  /* ============ FOTOS DE LOS PECES ============
     Coloca las fotos en la carpeta "img/" con estos nombres (.png o .jpg):
     linterna, murcielago, cofre, unicornio, loro, luna, vela
     Mientras no existan, se muestra un hueco punteado con el nombre. */
  const FISH = {
    linterna: "Pez linterna", murcielago: "Pez murciélago", cofre: "Pez cofre",
    unicornio: "Pez unicornio", loro: "Pez loro", luna: "Pez luna", vela: "Pez vela"
  };

  // Fotos que miran a la izquierda y deben ir hacia la derecha
  const FLIP = ["linterna", "cofre", "vela"];
  // Fotos ya recortadas (sin fondo blanco), generadas al arrancar desde fish-data.js
  const CUT = {};
  function fishImg(id) {
    const src = CUT[id] || `img/${id}.png`;
    return `<img src="${src}" alt="${FISH[id]}" data-id="${id}" class="${FLIP.includes(id) ? "flip" : ""}" draggable="false">`;
  }

  // Quita el fondo blanco: rellena desde los bordes todo lo casi blanco y lo vuelve transparente
  function cutOut(dataUrl) {
    return new Promise((resolve) => {
      const im = new Image();
      im.onload = () => {
        try {
          const w = im.naturalWidth, h = im.naturalHeight;
          const c = document.createElement("canvas"); c.width = w; c.height = h;
          const x = c.getContext("2d"); x.drawImage(im, 0, 0);
          const d = x.getImageData(0, 0, w, h), p = d.data;
          const bg = new Uint8Array(w * h), stack = [];
          const isWhite = (k) => p[k * 4] > 228 && p[k * 4 + 1] > 228 && p[k * 4 + 2] > 228;
          for (let i = 0; i < w; i++) stack.push(i, (h - 1) * w + i);
          for (let j = 0; j < h; j++) stack.push(j * w, j * w + w - 1);
          while (stack.length) {
            const k = stack.pop();
            if (bg[k] || !isWhite(k)) continue;
            bg[k] = 1;
            const cx = k % w;
            if (cx > 0) stack.push(k - 1); if (cx < w - 1) stack.push(k + 1);
            if (k >= w) stack.push(k - w); if (k < w * (h - 1)) stack.push(k + w);
          }
          let minX = w, minY = h, maxX = 0, maxY = 0;
          for (let k = 0; k < w * h; k++) {
            const cx = k % w, cy = (k / w) | 0;
            if (bg[k]) { p[k * 4 + 3] = 0; continue; }
            // borde suave: píxeles claros junto al fondo se vuelven semitransparentes
            if ((cx > 0 && bg[k - 1]) || (cx < w - 1 && bg[k + 1]) || (k >= w && bg[k - w]) || (k < w * (h - 1) && bg[k + w])) {
              const m = Math.min(p[k * 4], p[k * 4 + 1], p[k * 4 + 2]);
              p[k * 4 + 3] = Math.max(0, Math.min(255, (255 - m) * 4));
            }
            if (cx < minX) minX = cx; if (cx > maxX) maxX = cx; if (cy < minY) minY = cy; if (cy > maxY) maxY = cy;
          }
          x.putImageData(d, 0, 0);
          const cw = maxX - minX + 1, ch = maxY - minY + 1;
          if (cw < 10 || ch < 10) return resolve(dataUrl);
          const o = document.createElement("canvas"); o.width = cw; o.height = ch;
          o.getContext("2d").drawImage(c, minX, minY, cw, ch, 0, 0, cw, ch);
          resolve(o.toDataURL("image/png"));
        } catch (err) { resolve(dataUrl); }
      };
      im.onerror = () => resolve(null);
      im.src = dataUrl;
    });
  }
  function prepareFish() {
    const data = window.FISH_DATA || {};
    return Promise.all(Object.keys(data).map((id) => cutOut(data[id]).then((u) => { if (u) CUT[id] = u; })))
      .then(() => { if (Object.keys(CUT).length) document.body.classList.add("cut"); });
  }
  function fish(id, style, cls = "", inner = false) {
    const img = fishImg(id);
    return `<div class="fish ${cls}" data-label="${FISH[id]}" style="${style}">${inner ? `<div class="fish-inner">${img}</div>` : img}</div>`;
  }
  // Fallback: .png -> .jpg -> hueco vacío
  document.addEventListener("error", (e) => {
    const img = e.target;
    if (img.tagName !== "IMG" || !img.dataset.id) return;
    if (img.src.endsWith(".png")) { img.src = `img/${img.dataset.id}.jpg`; return; }
    const holder = img.closest(".fish, .disc");
    if (holder) holder.classList.add("empty");
    img.remove();
  }, true);

  /* ============ PIEZAS SVG ============ */
  const W = 1920, H = 1080;
  const rnd = (a, b) => a + Math.random() * (b - a);

  function svg(defs, body) {
    return `<svg class="bg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="paper"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" result="n"/>
          <feColorMatrix in="n" type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 .08"/></feComponentTransfer>
          <feComposite in2="SourceGraphic" operator="over"/></filter>
        <filter id="soft"><feGaussianBlur stdDeviation="6"/></filter>
        <filter id="blur30"><feGaussianBlur stdDeviation="30"/></filter>
        <radialGradient id="pearlG" cx="35%" cy="30%"><stop offset="0" stop-color="#fffbe0"/><stop offset=".45" stop-color="#ffd84a"/><stop offset="1" stop-color="#c98a06"/></radialGradient>
        <radialGradient id="pearlHalo"><stop offset="0" stop-color="#fff3a0" stop-opacity=".95"/><stop offset="1" stop-color="#ffd84a" stop-opacity="0"/></radialGradient>
        ${defs}
      </defs>${body}
      <rect width="${W}" height="${H}" filter="url(#paper)" opacity=".6" fill="transparent"/>
    </svg>`;
  }
  const water = (id, stops) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join("")}</linearGradient>`;
  function rays(color = "#ffffff") {
    let s = `<g class="rays" opacity=".5">`;
    for (let i = 0; i < 6; i++) { const x = 200 + i * 300 + rnd(-60, 60); s += `<polygon points="${x},0 ${x + 120},0 ${x + 380},${H} ${x + 120},${H}" fill="${color}" opacity=".12"/>`; }
    return s + `</g>`;
  }
  function floor(y, c1, c2) {
    return `<path d="M0 ${y} C 300 ${y - 60}, 600 ${y + 40}, 960 ${y - 20} S 1600 ${y - 70}, 1920 ${y} V 1080 H 0 Z" fill="${c1}"/>
      <path d="M0 ${y + 60} C 400 ${y + 10}, 800 ${y + 90}, 1200 ${y + 40} S 1700 ${y + 20}, 1920 ${y + 70} V 1080 H 0 Z" fill="${c2}"/>`;
  }
  function seaweed(x, base, h, color, delay = 0) {
    const w = 26;
    return `<path class="sway" style="animation-delay:${delay}s" d="M${x} ${base} C ${x - 40} ${base - h * .3}, ${x + 40} ${base - h * .6}, ${x - 10} ${base - h}
      C ${x + 30} ${base - h * .62}, ${x - 20} ${base - h * .3}, ${x + w} ${base} Z" fill="${color}" stroke="rgba(0,0,0,.15)" stroke-width="3"/>`;
  }
  function weeds(list) { return list.map(([x, b, h, c], i) => seaweed(x, b, h, c, -i * .7)).join(""); }
  function rock(x, y, r, c, hl) {
    return `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .62}" fill="${c}"/><ellipse cx="${x - r * .3}" cy="${y - r * .25}" rx="${r * .35}" ry="${r * .16}" fill="${hl}" opacity=".6"/>`;
  }
  function pearl(x, y, r) {
    return `<circle class="pearl-glow" cx="${x}" cy="${y}" r="${r * 3}" fill="url(#pearlHalo)"/>
      <circle cx="${x}" cy="${y}" r="${r}" fill="url(#pearlG)" stroke="#fff6c8" stroke-width="${r * .08}"/>
      <ellipse cx="${x - r * .35}" cy="${y - r * .4}" rx="${r * .28}" ry="${r * .16}" fill="#fff" opacity=".9"/>
      <g class="twinkle" fill="#fff"><path d="M${x + r * 1.2} ${y - r * 1.3} l8 22 22 8 -22 8 -8 22 -8 -22 -22 -8 22 -8z"/></g>`;
  }
  function coral(x, y, s, c) {
    return `<g transform="translate(${x} ${y}) scale(${s})" class="sway" style="animation-duration:6s">
      <path d="M0 0 C -10 -60, -60 -80, -70 -150 M0 0 C 0 -80, 10 -120, 0 -200 M0 0 C 20 -60, 70 -90, 80 -160 M-35 -90 C -60 -110, -90 -110, -110 -130 M40 -100 C 70 -120, 100 -110, 120 -140"
       stroke="${c}" stroke-width="26" stroke-linecap="round" fill="none"/>
      ${[[-70, -150], [0, -200], [80, -160], [-110, -130], [120, -140]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="17" fill="${c}"/><circle cx="${a - 4}" cy="${b - 5}" r="6" fill="#fff" opacity=".35"/>`).join("")}
    </g>`;
  }
  function brainCoral(x, y, r, c) {
    return `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .7}" fill="${c}"/>
      <path d="M${x - r * .7} ${y} q ${r * .2} -${r * .4} ${r * .4} 0 t ${r * .4} 0 t ${r * .4} 0 M${x - r * .5} ${y - r * .35} q ${r * .2} -${r * .25} ${r * .4} 0 t ${r * .4} 0" stroke="rgba(0,0,0,.2)" stroke-width="8" fill="none"/>`;
  }

  /* ============ ESCENARIOS ============ */
  const scenes = {
    salida: () => svg(water("w0", ["#7fe0f0", "#36b6d9", "#1a7fb8"]),
      `<rect width="${W}" height="${H}" fill="url(#w0)"/>${rays()}
       ${pearl(1500, 420, 60)}
       ${floor(900, "#f6d79a", "#ecbf72")}
       ${weeds([[80, 960, 360, "#3fae6a"], [150, 980, 260, "#5cc97f"], [1700, 950, 330, "#3fae6a"], [1790, 990, 240, "#86dd8f"], [1250, 960, 200, "#5cc97f"]])}
       ${coral(420, 960, 1, "#ff7a6b")}${coral(1080, 950, .8, "#ffb04a")}${brainCoral(1500, 950, 90, "#f290b5")}
       ${rock(700, 990, 80, "#c49a6c", "#e9c89b")}
       <g fill="#fff" opacity=".9"><path d="M300 980 l10 -10 10 10 -10 10z"/><circle cx="1350" cy="1010" r="10" fill="#ffb7c5"/></g>`),

    cueva: () => svg(`<radialGradient id="cv" cx="35%" cy="55%" r="70%"><stop offset="0" stop-color="#2b3a6b"/><stop offset=".6" stop-color="#141c3d"/><stop offset="1" stop-color="#05081a"/></radialGradient>`,
      `<rect width="${W}" height="${H}" fill="url(#cv)"/>
       <path d="M0 0 H1920 V170 C 1700 300, 1500 160, 1300 260 S 900 180, 700 280 S 300 160, 0 290 Z" fill="#0a0f26"/>
       <path d="M200 0 l40 230 40 -230 M560 0 l30 160 30 -160 M1100 0 l45 260 45 -260 M1500 0 l30 180 30 -180" fill="#1a2350"/>
       ${floor(860, "#1c2448", "#121935")}
       ${rock(300, 930, 160, "#273160", "#3c4a85")}${rock(1600, 940, 190, "#273160", "#3c4a85")}${rock(900, 1000, 120, "#1f2955", "#3c4a85")}
       <g class="twinkle" fill="#7ff3ff" opacity=".7"><circle cx="1300" cy="700" r="6"/><circle cx="1720" cy="560" r="5"/><circle cx="1180" cy="430" r="4"/><circle cx="160" cy="520" r="5"/></g>`),

    piedras: () => svg(water("w2", ["#8fd3c9", "#4aa3a8", "#2c6f86"]),
      `<rect width="${W}" height="${H}" fill="url(#w2)"/>${rays("#fffbe0")}
       <path d="M0 520 C 300 470, 600 560, 960 500 S 1600 450, 1920 520 V1080 H0Z" fill="#3c8a8f" opacity=".5"/>
       ${floor(780, "#d9b98a", "#c49f6c")}
       ${[[120, 900, 70], [330, 960, 90], [560, 900, 60], [760, 980, 100], [980, 910, 70], [1200, 990, 110], [1430, 920, 80], [1680, 980, 120], [1860, 900, 60]].map(([x, y, r], i) => rock(x, y, r, ["#9a8b7d", "#b3a08d", "#8c7f74"][i % 3], "#e6d8c6")).join("")}
       ${weeds([[50, 860, 260, "#4fb36e"], [1880, 860, 300, "#3e9d5c"], [640, 880, 160, "#6dcc84"]])}
       <g fill="#ff9d6b"><path d="M1500 860 l20 -40 20 40 40 10 -40 10 -20 40 -20 -40 -40 -10z"/></g>`),

    tunel: () => svg(water("w3", ["#5fa6c9", "#2f6f99", "#1b4568"]),
      `<rect width="${W}" height="${H}" fill="url(#w3)"/>
       <rect x="0" y="0" width="${W}" height="450" fill="#5b4a6e"/><rect x="0" y="660" width="${W}" height="420" fill="#5b4a6e"/>
       <path d="M0 450 C 300 480, 600 420, 960 470 S 1600 430, 1920 460 V0 H0Z" fill="#7a6491"/>
       <path d="M0 660 C 300 630, 600 690, 960 640 S 1600 680, 1920 650 V1080 H0Z" fill="#7a6491"/>
       ${[[150, 200], [500, 120], [900, 250], [1300, 150], [1700, 260], [300, 880], [800, 960], [1250, 860], [1650, 940]].map(([x, y]) => rock(x, y, 90, "#8e78a8", "#b6a3cc")).join("")}
       <g fill="#ffd36b" opacity=".85" class="twinkle"><circle cx="1000" cy="560" r="5"/><circle cx="1400" cy="530" r="4"/></g>`),

    abiertas: () => svg(water("w4", ["#9ff0ff", "#4cc3e8", "#1f7fc4", "#16509a"]),
      `<rect width="${W}" height="${H}" fill="url(#w4)"/>${rays()}
       <circle cx="960" cy="-200" r="500" fill="#fff" opacity=".18" filter="url(#blur30)"/>
       <g opacity=".35" fill="#0f4f8a"><path d="M1500 300 q30 -20 60 0 q-30 20 -60 0z M1580 340 q25 -16 50 0 q-25 16 -50 0z M1450 360 q25 -16 50 0 q-25 16 -50 0z"/></g>
       ${floor(980, "#7fc6dd", "#5aa9c9")}`),

    corales: () => svg(water("w5", ["#7ee6e0", "#38b3c4", "#1f7ea6"]),
      `<rect width="${W}" height="${H}" fill="url(#w5)"/>${rays("#fff6d8")}
       ${floor(860, "#ffe3b0", "#f3c98a")}
       ${coral(200, 960, 1.3, "#ff6f91")}${coral(1450, 940, 1.2, "#ffa64d")}${coral(1750, 990, 1, "#c07bff")}${coral(820, 980, 1.1, "#ff8a5b")}
       ${brainCoral(560, 950, 110, "#f7b2c9")}${brainCoral(1150, 980, 90, "#ffd36b")}
       ${weeds([[60, 960, 380, "#3fae6a"], [1050, 950, 300, "#5cc97f"], [1280, 980, 260, "#86dd8f"], [1880, 970, 360, "#3fae6a"]])}
       <g fill="#fff6" class="twinkle"><circle cx="700" cy="500" r="6"/><circle cx="1300" cy="380" r="5"/></g>`),

    meta: () => svg(`<radialGradient id="w6" cx="70%" cy="40%" r="80%"><stop offset="0" stop-color="#fff2b3"/><stop offset=".35" stop-color="#7fd8e8"/><stop offset="1" stop-color="#2380b8"/></radialGradient>`,
      `<rect width="${W}" height="${H}" fill="url(#w6)"/>${rays("#fff4c0")}
       ${floor(900, "#f6d79a", "#e9b866")}
       <path d="M1180 900 q160 -120 320 0 z" fill="#f7a8c4"/><path d="M1200 900 q140 -90 280 0" stroke="#e57aa3" stroke-width="10" fill="none"/>
       ${pearl(1340, 600, 110)}
       ${weeds([[80, 980, 320, "#3fae6a"], [1830, 980, 320, "#3fae6a"]])}${coral(300, 990, .9, "#ff7a6b")}${coral(1700, 990, .9, "#ffb04a")}`),

    fiesta: () => svg(`<radialGradient id="w7" cx="50%" cy="20%" r="90%"><stop offset="0" stop-color="#ffe9a0"/><stop offset=".4" stop-color="#4fc3e6"/><stop offset="1" stop-color="#1b5fa3"/></radialGradient>`,
      `<rect width="${W}" height="${H}" fill="url(#w7)"/>${rays("#fff4c0")}
       ${floor(1000, "#f6d79a", "#e9b866")}`)
  };

  /* Escenarios pintados (img/escenas/) — sustituyen a los SVG anteriores */
  const painted = (name, extra = "") => () =>
    `<div class="bg painted ${extra}" style="background-image:url('${(window.SCENE_DATA || {})[name] || `img/escenas/${name}.png`}')"></div><div class="vignette"></div><div class="motes">${motes()}</div>`;
  Object.assign(scenes, {
    salida: painted("salida"), cueva: painted("cueva", "framed"), piedras: painted("piedras"),
    tunel: painted("tunel"), abiertas: painted("abiertas"), corales: painted("corales"),
    meta: painted("meta"), fiesta: painted("meta", "dim")
  });
  function motes(n = 26) {
    let s = "";
    for (let i = 0; i < n; i++) s += `<i style="left:${rnd(0, 100)}%;top:${rnd(0, 100)}%;animation-duration:${rnd(6, 12)}s;animation-delay:${-rnd(0, 12)}s"></i>`;
    return s;
  }

  /* ============ UTILIDADES DE ESCENA ============ */
  function bubbles(n = 14) {
    let s = "";
    for (let i = 0; i < n; i++) {
      const sz = rnd(18, 60);
      s += `<span class="bubble" style="left:${rnd(0, 100)}%;width:${sz}px;height:${sz}px;--dx:${rnd(-80, 80)}px;animation-duration:${rnd(7, 14)}s;animation-delay:${-rnd(0, 14)}s"></span>`;
    }
    return s;
  }
  function confetti(n = 70) {
    const cols = ["#f2a65a", "#ffd98a", "#9fd8d0", "#e98a7a", "#fff3d6", "#7fb8b0"];
    let s = "";
    for (let i = 0; i < n; i++) s += `<span class="confetti" style="left:${rnd(0, 100)}%;background:${cols[i % cols.length]};--dx:${rnd(-150, 150)}px;animation-duration:${rnd(4, 8)}s;animation-delay:${-rnd(0, 8)}s;transform:rotate(${rnd(0, 360)}deg)"></span>`;
    return s;
  }
  const N = (t) => `<p class="narr">${t}</p>`;
  const S = (t, alt) => `<p class="say${alt ? " alt" : ""}">${t}</p>`;
  const D = (t) => `<p class="dato">${t}</p>`;
  const B = (t) => `<p class="boom">${t}</p>`;
  const box = (pos, html) => `<div class="textbox ${pos}">${html}</div>`;

  /* ============ PÁGINAS ============ */
  const pages = [
    // PORTADA
    () => scenes.salida() + bubbles(18) +
      `<h1 class="title cover">LA GRAN CARRERA<br>DEL MAR</h1>`,

    // INICIO DEL CUENTO
    () => scenes.salida() + bubbles(14) +
      fish("linterna", "left:120px;top:400px;width:260px;height:200px", "swim") +
      fish("loro", "left:440px;top:470px;width:260px;height:200px;animation-delay:-1s", "swim") +
      fish("unicornio", "left:760px;top:400px;width:260px;height:200px;animation-delay:-2s", "swim") +
      fish("cofre", "left:1080px;top:470px;width:220px;height:180px;animation-delay:-3s", "swim") +
      box("bottom", N("¡Hoy es la gran carrera del mar! El primero en tocar la Perla Dorada será el campeón del océano.") + B("¡Preparados, listos… YA!")),

    // 1 LINTERNA
    () => scenes.cueva() + bubbles(8) +
      `<div class="darkness"></div><div class="lantern-glow" style="left:60px;top:200px;width:820px;height:820px"></div>` +
      fish("linterna", "left:220px;top:420px;width:500px;height:380px", "enter-left") +
      box("right", N("Los peces comenzaron a nadar, pero enseguida llegaron a una cueva muy oscura.") +
        S("—¡No veo nada! —gritaron.", true) + S("—¡Apartaos, que yo tengo luz! —dijo el pez linterna.") +
        N("¡Y encendió su lucecita!") + D("¿Sabíais que tiene unos órganos especiales que producen luz? ¡Es como llevar una linterna incorporada!")),

    // 2 MURCIÉLAGO
    () => scenes.piedras() + bubbles(10) +
      fish("murcielago", "left:0;top:600px;width:420px;height:300px", "walk", true) +
      box("right", N("Al salir de la cueva encontraron un camino lleno de piedras.") +
        S("—¡Yo no necesito nadar! —dijo el pez murciélago.") +
        N("Y empezó a caminar por el fondo del mar con sus aletas.") +
        D("¡Menudo caminante! Este pez utiliza sus aletas como si fueran pequeñas patas.")),

    // 3 COFRE
    () => scenes.tunel() + bubbles(8) +
      fish("cofre", "left:300px;top:420px;width:300px;height:280px", "tunnel-pass") +
      box("right", N("De repente, apareció un túnel estrechísimo.") +
        S("—¡Yo paso! —dijo el pez cofre.") +
        N("Su cuerpo parecía una cajita y estaba protegido por una armadura de placas duras.") +
        S("—¡Soy un pez con armadura! ¡Nadie me detiene!")),

    // 4 UNICORNIO
    () => scenes.abiertas() + bubbles(16) +
      fish("unicornio", "left:160px;top:300px;width:620px;height:460px", "enter-left") +
      box("right", N("Más adelante, todos se quedaron boquiabiertos.") +
        S("—¡Un unicornio! ¡Un unicornio en el mar!", true) +
        N("Pero no era un unicornio de verdad. ¡Era el pez unicornio!") +
        D("Tenía un cuerno en la cabeza, que en realidad es una prolongación de su frente.") +
        S("—¡No os quedéis mirando! ¡Que voy a ganar! —dijo mientras seguía nadando.")),

    // 5 LORO
    () => scenes.corales() + bubbles(10) +
      fish("loro", "left:160px;top:380px;width:520px;height:400px", "bite", true) +
      `<div class="crunch" style="left:620px;top:340px">¡CRUNCH!</div>` +
      [0, 1, 2, 3, 4, 5].map(i => `<span class="sand" style="left:${300 + i * 30}px;top:760px;animation-delay:${-i * .4}s"></span>`).join("") +
      box("right", N("El camino estaba lleno de corales y algas.") +
        S("—¡Qué hambre tengo! —dijo el pez loro.") +
        N("Y empezó a comer con su boca en forma de pico.") + B("¡CRUNCH, CRUNCH!") +
        D("¿Y sabéis qué es lo más curioso? ¡El pez loro fabrica arena con lo que come y después la expulsa! ¡Ayuda a crear algunas playas!")),

    // 6 LUNA
    () => scenes.meta() + bubbles(12) +
      fish("luna", "left:60px;top:160px;width:820px;height:760px", "slow-in") +
      box("right", N("¡La Perla Dorada ya estaba cerca!") +
        N("Pero entonces apareció el pez luna. ¡Era enorme!") +
        S("—¡Esperadme, que voy un poquito despacio!") +
        D("El pez luna es uno de los peces óseos más pesados del mundo. ¡Puede llegar a pesar más de 2.000 kilos!") +
        N("Con un último movimiento llegó hasta la meta.")),

    // FINAL A — VELA
    () => scenes.meta() + bubbles(12) +
      `<div class="speedlines">${[260, 340, 420, 500, 580, 660].map((t, i) => `<i style="top:${t}px;width:${rnd(500, 900)}px;animation-delay:${.6 + i * .03}s"></i>`).join("")}</div>` +
      fish("vela", "left:0;top:300px;width:700px;height:420px", "flash") +
      box("right", N("¡Todos estaban a punto de tocar la Perla Dorada cuando…!") + B("¡¡¡FIIIIIIIIUUUU!!!") +
        N("Una sombra pasó como un rayo por delante de ellos.") + N("¡Era el pez vela!") +
        S("—¡Hola, amigos! ¡Soy el pez más rápido del océano! —saludó.") +
        N("¡Y en un abrir y cerrar de ojos tocó la Perla Dorada!")),

    // FINAL B — GANADOR
    () => scenes.meta() + bubbles(20) + confetti(40) +
      fish("vela", "left:120px;top:240px;width:700px;height:460px", "swim") +
      box("right", S("—¡Tenemos un ganador! —anunció una voz.", true) +
        N("El pez vela recibió su perla dorada por ser el más rápido.") +
        N("Pero no fue el único, porque había perlas doradas para todos, porque cada uno aportaba algo diferente al mar, y eso hacía que el mundo acuatico fuera maravilloso.") +
        B("¡FIN!")),

    // FINAL C — JUEGO: asociar cada curiosidad con su pez
    () => scenes.fiesta() + bubbles(16) +
      `<div class="game">
        <div class="qcard"><span class="qlabel">¿Quién es?</span><p class="qtext"></p></div>
        <div class="medals gmedals">` +
      Object.keys(FISH).map((id, i) => `<div class="medal" data-id="${id}" style="animation-delay:${.3 + i * .15}s"><div class="ribbon"></div><div class="disc">${fishImg(id)}<span class="perla"></span></div><div class="name">${FISH[id]}</div></div>`).join("") +
      `</div><div class="party"></div></div>`
  ];

  /* ============ MOTOR ============ */
  const stage = document.getElementById("stage");
  const hint = document.getElementById("hint");
  const dots = document.getElementById("dots");
  dots.innerHTML = pages.map(() => "<i></i>").join("");
  let current = -1, busy = false;

  function fitStage() {
    const s = Math.min(innerWidth / W, innerHeight / H);
    stage.style.transform = `translate(-50%, -50%) scale(${s})`;
  }
  function fitText(page) {
    page.querySelectorAll(".textbox").forEach((b) => {
      let size = 58;
      b.style.fontSize = size + "px";
      while ((b.scrollHeight > b.clientHeight + 1) && size > 26) { size -= 2; b.style.fontSize = size + "px"; }
    });
  }
  function show(i, dir) {
    if (i < 0 || i >= pages.length || i === current || busy) return;
    busy = true;
    const old = stage.querySelector(".page:not(.leaving)");
    const page = document.createElement("section");
    page.className = "page";
    page.innerHTML = pages[i]();
    stage.appendChild(page);
    fitText(page);
    const g = page.querySelector(".game");
    if (g) initGame(g);
    if (old) {
      old.classList.add("leaving", dir > 0 ? "leave-next" : "leave-prev");
      page.classList.add(dir > 0 ? "enter-next" : "enter-prev");
      setTimeout(() => old.remove(), 900);
    }
    current = i;
    [...dots.children].forEach((d, k) => d.classList.toggle("on", k === i));
    hint.classList.toggle("hide", i === pages.length - 1);
    btnPrev.classList.toggle("off", i === 0);
    setTimeout(() => (busy = false), old ? 700 : 0);
  }
  const next = () => show(current + 1, 1);
  const prev = () => show(current - 1, -1);

  const btnPrev = document.getElementById("btnPrev");
  btnPrev.addEventListener("pointerup", (e) => { e.stopPropagation(); prev(); });
  hint.addEventListener("pointerup", (e) => { e.stopPropagation(); next(); });
  document.addEventListener("pointerup", (e) => {
    if (e.clientX < innerWidth * 0.15) prev(); else next();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter" || e.key === "PageDown") { e.preventDefault(); next(); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); prev(); }
    else if (e.key === "f" || e.key === "F") { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); }
  });
  document.addEventListener("contextmenu", (e) => e.preventDefault());
  addEventListener("resize", fitStage);
  fitStage();
  prepareFish().then(() => show(0, 1));

  /* ============ JUEGO FINAL ============ */
  const FACTS = {
    linterna: "Tengo una lucecita para ver en la oscuridad.",
    murcielago: "Camino por el fondo del mar con mis aletas, como si fueran patas.",
    cofre: "Mi cuerpo es como una cajita con armadura de placas duras.",
    unicornio: "Tengo un cuerno en la cabeza, ¡como un unicornio!",
    loro: "Como corales con mi pico y fabrico arena para las playas.",
    luna: "Soy enorme y puedo pesar más de 2.000 kilos.",
    vela: "Soy el pez más rápido del océano."
  };
  let audio;
  function tone(freqs, type = "sine") {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      freqs.forEach((f, i) => {
        const o = audio.createOscillator(), gn = audio.createGain(), t = audio.currentTime + i * .12;
        o.type = type; o.frequency.value = f; o.connect(gn); gn.connect(audio.destination);
        gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(.25, t + .02); gn.gain.exponentialRampToValueAtTime(0.0001, t + .5);
        o.start(t); o.stop(t + .55);
      });
    } catch (e) { /* sin sonido */ }
  }
  function initGame(g) {
    const order = Object.keys(FACTS).sort(() => Math.random() - .5);
    const card = g.querySelector(".qcard"), qtext = g.querySelector(".qtext"), label = g.querySelector(".qlabel");
    let step = 0, locked = false;
    const ask = () => {
      card.classList.remove("ok"); card.classList.add("pop");
      label.textContent = `¿Quién es? · ${step + 1} de ${order.length}`;
      qtext.textContent = `«${FACTS[order[step]]}»`;
      setTimeout(() => card.classList.remove("pop"), 600);
    };
    g.addEventListener("pointerup", (e) => {
      e.stopPropagation();
      const m = e.target.closest(".medal");
      if (!m || locked || step >= order.length || m.classList.contains("won")) return;
      if (m.dataset.id === order[step]) {
        locked = true;
        m.classList.add("won"); card.classList.add("ok");
        label.textContent = "¡Muy bien!";
        qtext.textContent = `¡Es el ${FISH[m.dataset.id].toLowerCase()}! Gana su perla dorada.`;
        tone([660, 880, 1320]);
        setTimeout(() => {
          step++; locked = false;
          if (step < order.length) ask(); else finish();
        }, 2200);
      } else {
        m.classList.remove("nope"); void m.offsetWidth; m.classList.add("nope");
        tone([220, 180], "triangle");
      }
    });
    const finish = () => {
      card.classList.add("ok", "pop");
      label.textContent = "¡FIN!";
      qtext.textContent = "¡Perlas doradas para todos!";
      g.querySelector(".party").innerHTML = confetti(90);
      tone([523, 659, 784, 1047]);
    };
    ask();
  }
})();

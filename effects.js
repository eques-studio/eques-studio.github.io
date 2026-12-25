// Site effects: living hero (cape, crows, sword glint, slash), scroll reveals,
// torch light on cards, roadmap trail, gallery viewer.
// Everything here is decoration: without this file the page still works.
(function () {
  const root = document.documentElement;
  const isTurkish = root.lang === "tr";
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const all = function (selector) {
    return Array.from(document.querySelectorAll(selector));
  };

  // 1. Gallery viewer (also used by the work in progress shots)
  const shots = all(".gallery-grid img, .wip-row img");
  if (shots.length && window.HTMLDialogElement) {
    const viewer = document.createElement("dialog");
    viewer.className = "viewer";
    viewer.setAttribute("aria-label", isTurkish ? "Görsel" : "Image");
    const big = document.createElement("img");
    const makeButton = function (name, label, sign) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "viewer-" + name;
      b.setAttribute("aria-label", label);
      b.textContent = sign;
      viewer.appendChild(b);
      return b;
    };
    viewer.appendChild(big);
    const prev = makeButton("prev", isTurkish ? "Önceki görsel" : "Previous image", "‹");
    const next = makeButton("next", isTurkish ? "Sonraki görsel" : "Next image", "›");
    const close = makeButton("close", isTurkish ? "Kapat" : "Close", "×");
    document.body.appendChild(viewer);

    let at = 0;
    const show = function (i) {
      at = (i + shots.length) % shots.length;
      big.src = shots[at].src;
      big.alt = shots[at].alt;
      if (!calm && big.animate) {
        big.animate(
          [{ opacity: 0, transform: "scale(0.97)" }, { opacity: 1, transform: "none" }],
          { duration: 260, easing: "ease-out" }
        );
      }
    };
    const open = function (i) {
      show(i);
      viewer.showModal();
    };
    shots.forEach(function (img, i) {
      const link = img.closest("a");
      if (link) {
        link.addEventListener("click", function (e) {
          if (e.ctrlKey || e.metaKey || e.shiftKey) return;
          e.preventDefault();
          open(i);
        });
        return;
      }
      img.tabIndex = 0;
      img.setAttribute("role", "button");
      img.addEventListener("click", function () { open(i); });
      img.addEventListener("keydown", function (e) {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        open(i);
      });
    });
    prev.addEventListener("click", function () { show(at - 1); });
    next.addEventListener("click", function () { show(at + 1); });
    close.addEventListener("click", function () { viewer.close(); });
    viewer.addEventListener("click", function (e) {
      if (e.target === viewer) viewer.close();
    });
    viewer.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") show(at - 1);
      if (e.key === "ArrowRight") show(at + 1);
    });
  }

  if (!window.IntersectionObserver) return;

  // 2. Light up the menu item of the section on screen
  const links = all(".nav-link");
  const spy = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        const link = links.find(function (a) {
          return a.getAttribute("href") === "#" + entry.target.id;
        });
        links.forEach(function (a) {
          if (a === link) a.setAttribute("aria-current", "true");
          else a.removeAttribute("aria-current");
        });
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  all("main section[id], footer[id]").forEach(function (s) { spy.observe(s); });

  // 3. Roadmap trail: gold runs down to the phase the team is really in
  const list = document.querySelector(".roadmap-list");
  const active = list && list.querySelector(".is-active .phase-num");
  let trail = null;
  if (active) {
    trail = document.createElement("div");
    trail.className = "roadmap-trail";
    trail.setAttribute("aria-hidden", "true");
    trail.appendChild(document.createElement("span"));
    list.prepend(trail);
  }
  function drawTrail() {
    if (!trail) return;
    const box = trail.getBoundingClientRect();
    const mark = active.getBoundingClientRect();
    if (!box.height) return;
    const limit = mark.top + mark.height / 2 - box.top;
    const reached = calm ? limit : window.innerHeight * 0.62 - box.top;
    const part = Math.max(0, Math.min(limit, reached)) / box.height;
    trail.firstChild.style.transform = "scaleY(" + part + ")";
  }
  window.addEventListener("resize", drawTrail);
  drawTrail();

  if (calm) return;

  // 4. Things arrive as they are scrolled to
  const arrivals = all(
    ".section-header, .card:not(.roadmap-card), .roadmap-item, .banner, .elian-visual, .elian-text, .gallery-grid img, .wip-shots"
  );
  const arrive = new IntersectionObserver(
    function (entries) {
      let order = 0;
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        const node = entry.target;
        arrive.unobserve(node);
        node.style.animationDelay = Math.min(order++, 5) * 80 + "ms";
        node.classList.remove("fx-wait");
        node.classList.add("fx-in");
      });
    },
    { rootMargin: "0px 0px -8% 0px" }
  );
  arrivals.forEach(function (node) {
    if (node.getBoundingClientRect().top < window.innerHeight) return;
    node.classList.add("fx-wait");
    arrive.observe(node);
  });

  // 5. Torch light follows the pointer over cards
  if (canHover) {
    all(".card").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        const box = card.getBoundingClientRect();
        card.style.setProperty("--mx", e.clientX - box.left + "px");
        card.style.setProperty("--my", e.clientY - box.top + "px");
      });
    });
  }

  // 6. Elian's portrait: cloak hem sways, torch light slides over the armor,
  // and a glint runs down the sword
  (function () {
    const stage = document.querySelector("#elian");
    const img = stage && stage.querySelector(".elian-visual img");
    if (!img) return;
    const W = 498;
    const H = 1100;
    const PAD = 22; // room for the cloak to swing past the drawing's edge
    const TOP = 616;
    const END = 920;
    const RIGHT = 392;
    // The cloak's inner edge on the left follows the sword, then the leg
    const inner = function (y) {
      return Math.round(Math.min(138, 94 + (y - 600) * 0.36));
    };
    const layer = function () {
      const c = document.createElement("canvas");
      c.width = W + PAD * 2;
      c.height = H;
      return c;
    };
    const view = layer();
    const body = layer();
    const light = layer();
    const v = view.getContext("2d");
    const l = light.getContext("2d");
    if (!v || !l) return;
    view.className = "elian-live";
    view.setAttribute("aria-hidden", "true");

    let on = false;
    let ready = false;
    let before = 0;
    let shineAt = 0;
    let target = null;
    let lx = W / 2;
    let ly = 300;

    function draw(now) {
      const t = now / 1000;
      const dt = Math.min(0.05, (now - before) / 1000);
      before = now;
      v.clearRect(0, 0, view.width, H);
      v.drawImage(body, 0, 0);
      for (let y = TOP; y < END; y++) {
        const loose = Math.pow((y - TOP) / (END - TOP), 1.3);
        const a = inner(y);
        const wind = loose * (7 * Math.sin(t * 1.7 - y * 0.012) + 3.5 * Math.sin(t * 2.9 - y * 0.021));
        const wind2 = loose * (7 * Math.sin(t * 1.7 - y * 0.012 + 0.9) + 3.5 * Math.sin(t * 2.6 - y * 0.02));
        v.drawImage(img, 0, y, a, 1, PAD + wind, y, a - wind, 1);
        v.drawImage(img, RIGHT, y, W - RIGHT, 1, PAD + RIGHT, y, W - RIGHT + wind2, 1);
      }

      // Torch: follows the pointer, wanders by itself when there is none
      const goal = target || {
        x: W / 2 + Math.sin(t * 0.55) * 210,
        y: 380 + Math.sin(t * 0.37) * 260
      };
      const ease = Math.min(1, dt * 3.5);
      lx += (goal.x - lx) * ease;
      ly += (goal.y - ly) * ease;
      const flicker = 0.85 + 0.09 * Math.sin(t * 9) + 0.06 * Math.sin(t * 23);
      const glow = l.createRadialGradient(lx + PAD, ly, 0, lx + PAD, ly, 290);
      glow.addColorStop(0, "rgba(255,178,92," + 0.85 * flicker + ")");
      glow.addColorStop(0.5, "rgba(240,120,50," + 0.38 * flicker + ")");
      glow.addColorStop(1, "rgba(230,80,40,0)");
      l.globalCompositeOperation = "source-over";
      l.clearRect(0, 0, light.width, H);
      l.fillStyle = glow;
      l.fillRect(0, 0, light.width, H);
      l.globalCompositeOperation = "destination-in";
      l.drawImage(view, 0, 0);
      v.globalCompositeOperation = "overlay";
      v.drawImage(light, 0, 0);
      v.globalCompositeOperation = "source-over";

      const g = (now - shineAt) / 800;
      if (g > 1.6) shineAt = now + 4500 + Math.random() * 3500;
      if (g < 0) return;
      const at = function (p) {
        return [PAD + 108 + 188 * p, 580 + 423 * p];
      };
      if (g < 1) {
        const p = at(g);
        const shine = v.createRadialGradient(p[0], p[1], 0, p[0], p[1], 58);
        shine.addColorStop(0, "rgba(255,255,255,1)");
        shine.addColorStop(1, "rgba(255,236,190,0)");
        const from = at(Math.max(0, g - 0.15));
        const to = at(Math.min(1, g + 0.15));
        v.globalCompositeOperation = "source-atop";
        v.strokeStyle = shine;
        v.lineWidth = 17;
        v.beginPath();
        v.moveTo(from[0], from[1]);
        v.lineTo(to[0], to[1]);
        v.stroke();
        v.globalCompositeOperation = "source-over";
      } else {
        const tip = at(1);
        const size = Math.sin(((g - 1) / 0.6) * Math.PI) * 30;
        v.fillStyle = "#fffaf0";
        v.beginPath();
        for (let i = 0; i < 8; i++) {
          const k = i % 2 ? size * 0.1 : i % 4 ? size * 0.55 : size;
          v.lineTo(tip[0] + Math.sin((i * Math.PI) / 4) * k, tip[1] - Math.cos((i * Math.PI) / 4) * k);
        }
        v.fill();
      }
    }
    function frameLoop(now) {
      if (!on || !ready) return;
      draw(now);
      requestAnimationFrame(frameLoop);
    }
    function start() {
      if (ready) return;
      ready = true;
      // Everything except the loose cloak is drawn once
      const b = body.getContext("2d");
      b.drawImage(img, PAD, 0);
      b.clearRect(PAD + RIGHT, TOP, W, END - TOP);
      for (let y = TOP; y < END; y++) b.clearRect(0, y, PAD + inner(y), 1);
      const figure = document.createElement("div");
      figure.className = "elian-figure";
      img.replaceWith(figure);
      figure.append(img, view);
      shineAt = performance.now() + 1200;
      draw(performance.now());
      figure.classList.add("is-live");
      requestAnimationFrame(frameLoop);
    }
    if (img.complete && img.naturalWidth) start();
    else img.addEventListener("load", start);

    if (canHover) {
      stage.addEventListener("pointermove", function (e) {
        const box = view.getBoundingClientRect();
        const scale = view.width / box.width;
        target = {
          x: Math.max(-60, Math.min(W + 60, (e.clientX - box.left) * scale - PAD)),
          y: (e.clientY - box.top) * scale
        };
      });
      stage.addEventListener("pointerleave", function () { target = null; });
    }
    new IntersectionObserver(function (entries) {
      const seen = entries[entries.length - 1].isIntersecting;
      if (seen === on) return;
      on = seen;
      if (on) {
        before = performance.now();
        requestAnimationFrame(frameLoop);
      }
    }).observe(stage);
  })();

  // 7. Hero
  const hero = document.querySelector(".hero");
  const frame = document.querySelector(".knight-frame");
  const knight = document.querySelector(".knight-img");
  const sky = document.querySelector(".hero-sky");
  const crowCanvas = document.querySelector(".hero-crows");
  if (!hero || !knight || !sky || !crowCanvas) {
    window.addEventListener("scroll", drawTrail, { passive: true });
    return;
  }

  // The cape: the drawing is cut into 1px columns, and columns further from
  // the shoulder swing more. Everything right of CAPE_EDGE stays untouched.
  const W = 512;
  const H = 470;
  const CAPE_EDGE = 238;
  const CAPE_TIP = 46;
  const BLADE = { x1: 384, y1: 252, x2: 484, y2: 193 };
  const cape = document.createElement("canvas");
  cape.width = W;
  cape.height = H;
  cape.className = "knight-live";
  cape.setAttribute("aria-hidden", "true");
  const cc = cape.getContext("2d");
  let capeReady = false;
  let gust = 0;
  let glintAt = 1500;

  function startCape() {
    if (capeReady || !cc) return;
    capeReady = true;
    frame.appendChild(cape);
    drawCape(performance.now());
    frame.classList.add("is-live");
  }
  if (knight.complete && knight.naturalWidth) startCape();
  else knight.addEventListener("load", startCape);

  function drawCape(now) {
    const t = now / 1000;
    const wind = 1 + 0.35 * Math.sin(t * 0.7) + gust;
    cc.clearRect(0, 0, W, H);
    cc.drawImage(knight, CAPE_EDGE, 0, W - CAPE_EDGE, H, CAPE_EDGE, 0, W - CAPE_EDGE, H);
    for (let x = 14; x < CAPE_EDGE; x++) {
      const far = Math.min(1.1, (CAPE_EDGE - x) / (CAPE_EDGE - CAPE_TIP));
      const pull = far * far * wind;
      const dy = pull * (7 * Math.sin(far * 5.2 - t * 2.6) + 3 * Math.sin(far * 9 - t * 4.1));
      const from = x + pull * 3.5 * Math.sin(far * 3 - t * 1.9);
      cc.drawImage(knight, Math.max(0, from), 0, 1.6, H, x, dy, 1.6, H);
    }

    // A glint runs up the blade
    const g = (now - glintAt) / 650;
    if (g > 1.6) glintAt = now + 5000 + Math.random() * 4000;
    if (g < 0) return;
    const p = Math.min(1, g);
    const gx = BLADE.x1 + (BLADE.x2 - BLADE.x1) * p;
    const gy = BLADE.y1 + (BLADE.y2 - BLADE.y1) * p;
    if (g < 1) {
      cc.save();
      cc.globalCompositeOperation = "source-atop";
      cc.beginPath();
      cc.rect(BLADE.x1, 180, W - BLADE.x1, 85);
      cc.clip();
      const light = cc.createRadialGradient(gx, gy, 0, gx, gy, 24);
      light.addColorStop(0, "rgba(255,255,255,1)");
      light.addColorStop(1, "rgba(255,240,200,0)");
      cc.fillStyle = light;
      cc.fillRect(gx - 24, gy - 24, 48, 48);
      cc.restore();
    } else {
      const s = Math.sin(((g - 1) / 0.6) * Math.PI) * 15;
      cc.fillStyle = "#fffaf0";
      cc.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 ? s * 0.12 : i % 4 ? s * 0.6 : s;
        cc.lineTo(BLADE.x2 + Math.sin((i * Math.PI) / 4) * r, BLADE.y2 - Math.cos((i * Math.PI) / 4) * r);
      }
      cc.fill();
    }
  }

  // Crows over the castle
  const bc = crowCanvas.getContext("2d");
  const crows = [];
  let w = 0;
  let h = 0;
  function size() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    w = hero.clientWidth;
    h = hero.clientHeight;
    crowCanvas.width = w * dpr;
    crowCanvas.height = h * dpr;
    bc.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function flock(x) {
    const count = w < 700 ? 4 : 7;
    const y = h * (0.1 + Math.random() * 0.14);
    for (let i = 0; i < count; i++) {
      const scale = 0.55 + Math.random() * 0.6;
      crows.push({
        x: x - Math.random() * 260,
        y: y + (Math.random() - 0.5) * 130,
        vx: 34 + scale * 26,
        vy: (Math.random() - 0.5) * 5,
        scale: scale,
        beat: Math.random() * 6,
        rate: 6 + Math.random() * 2.5,
        fear: 0
      });
    }
  }
  function drawCrow(c) {
    // Beats its wings, then glides for a moment
    const glide = Math.sin(c.beat * 0.23) > 0.45 && !c.fear;
    const flap = glide ? 0.25 : Math.sin(c.beat);
    const s = 13 * c.scale;
    bc.save();
    bc.translate(c.x, c.y);
    bc.rotate(Math.atan2(c.vy, Math.abs(c.vx)) * 0.6);
    if (c.vx < 0) bc.scale(-1, 1);
    bc.beginPath();
    bc.moveTo(s * 1.15, -s * 0.05); // beak
    bc.quadraticCurveTo(s * 0.6, -s * 0.34, 0, -s * 0.16);
    bc.lineTo(-s * 1.15, -s * 0.12); // tail
    bc.lineTo(-s * 1.05, s * 0.16);
    bc.quadraticCurveTo(0, s * 0.36, s * 1.15, -s * 0.05);
    bc.fill();
    for (let side = 0; side < 2; side++) {
      const up = -flap * s * (side ? 1.1 : 1.45);
      const lean = side ? s * 0.35 : -s * 0.1;
      bc.beginPath();
      bc.moveTo(s * 0.4, -s * 0.1);
      bc.quadraticCurveTo(s * 0.45 + lean, up * 0.75, -s * 0.35 + lean, up * 1.15);
      bc.lineTo(-s * 0.5 + lean, up * 0.85);
      bc.lineTo(-s * 0.75 + lean, up * 0.8);
      bc.lineTo(-s * 0.7 + lean, up * 0.5);
      bc.quadraticCurveTo(-s * 0.5, 0, -s * 0.45, 0);
      bc.fill();
    }
    bc.restore();
  }
  function drawCrows(dt) {
    bc.clearRect(0, 0, w, h);
    bc.fillStyle = "#040509";
    for (let i = crows.length - 1; i >= 0; i--) {
      const c = crows[i];
      c.fear = Math.max(0, c.fear - dt * 0.5);
      c.beat += dt * c.rate * (1 + c.fear * 1.6);
      c.x += c.vx * dt * (1 + c.fear);
      c.y += c.vy * dt * (1 + c.fear) + Math.sin(c.beat * 0.3) * 5 * dt;
      if (c.x > w + 60 || c.x < -420 || c.y < -80) crows.splice(i, 1);
      else drawCrow(c);
    }
    if (!crows.length) flock(-40);
  }

  // Click or tap an empty spot in the hero: Elian's blade cuts there
  const strikeCanvas = document.createElement("canvas");
  strikeCanvas.className = "hero-strike";
  strikeCanvas.setAttribute("aria-hidden", "true");
  hero.appendChild(strikeCanvas);
  const sc = strikeCanvas.getContext("2d");
  let cuts = [];
  let sparks = [];
  let side = 1;
  function sizeStrike() {
    strikeCanvas.width = hero.clientWidth;
    strikeCanvas.height = hero.clientHeight;
  }
  hero.addEventListener("click", function (e) {
    if (e.target.closest("a, button, .platform-badge, .status-pill")) return;
    if (String(window.getSelection())) return;
    const box = hero.getBoundingClientRect();
    const x = e.clientX - box.left;
    const y = e.clientY - box.top;
    side = -side;
    cuts.push({ x: x, y: y, age: 0, side: side, tilt: -0.5 + Math.random() * 0.5 });
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 90 + Math.random() * 330;
      sparks.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, life: 0.4 + Math.random() * 0.5, age: 0, red: Math.random() > 0.6 });
    }
    gust = 1.1;
    glintAt = performance.now();
    crows.forEach(function (c) {
      const dx = c.x - x;
      const dy = c.y - y;
      const near = Math.max(0.35, 1 - Math.hypot(dx, dy) / 900);
      c.fear = 2.4 * near;
      c.vx = (dx < 0 ? -1 : 1) * (60 + 60 * near);
      c.vy = -30 - 60 * near;
    });
  });
  function drawStrike(dt) {
    if (!cuts.length && !sparks.length) return;
    sc.clearRect(0, 0, strikeCanvas.width, strikeCanvas.height);
    cuts = cuts.filter(function (c) { return (c.age += dt) < 0.42; });
    sparks = sparks.filter(function (s) { return (s.age += dt) < s.life; });
    cuts.forEach(function (c) {
      const grow = 1 - Math.pow(1 - Math.min(1, c.age / 0.15), 3);
      const fade = c.age < 0.15 ? 1 : 1 - (c.age - 0.15) / 0.27;
      const R = 125;
      const a0 = -1.25;
      const a1 = a0 + 2.5 * grow;
      sc.save();
      sc.translate(c.x, c.y);
      sc.rotate(c.tilt);
      sc.scale(c.side, 1);
      sc.translate(-R * 0.8, 0);
      sc.globalAlpha = fade;
      sc.shadowColor = "rgba(230,57,70,0.95)";
      sc.shadowBlur = 26;
      const ink = sc.createLinearGradient(0, -R, 0, R);
      ink.addColorStop(0, "#E63946");
      ink.addColorStop(0.45, "#FFF6E0");
      ink.addColorStop(1, "#E5C76B");
      sc.fillStyle = ink;
      sc.beginPath();
      sc.arc(0, 0, R, a0, a1);
      // The inner edge bows less, which gives the cut its crescent
      const thick = 30 * fade;
      for (let i = 0; i <= 24; i++) {
        const a = a1 + ((a0 - a1) * i) / 24;
        const r = R - thick * Math.sin((Math.PI * i) / 24);
        sc.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      sc.fill();
      sc.restore();
    });
    sc.lineWidth = 2;
    sparks.forEach(function (s) {
      s.vy += 620 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      sc.globalAlpha = 1 - s.age / s.life;
      sc.strokeStyle = s.red ? "#FF6B5E" : "#FFE2A0";
      sc.beginPath();
      sc.moveTo(s.x, s.y);
      sc.lineTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03);
      sc.stroke();
    });
    sc.globalAlpha = 1;
  }

  // Depth: sky, crows and knight shift by different amounts
  let aimX = 0;
  let aimY = 0;
  let nowX = 0;
  let nowY = 0;
  if (canHover) {
    hero.addEventListener("pointermove", function (e) {
      aimX = e.clientX / window.innerWidth - 0.5;
      aimY = e.clientY / window.innerHeight - 0.5;
    });
    hero.addEventListener("pointerleave", function () { aimX = aimY = 0; });
  }
  function depth(dt) {
    const ease = Math.min(1, dt * 4);
    nowX += (aimX - nowX) * ease;
    nowY += (aimY - nowY) * ease;
    const y = Math.min(window.scrollY, h);
    sky.style.transform = "translate3d(" + nowX * -18 + "px," + (nowY * -10 + y * 0.22) + "px,0)";
    crowCanvas.style.transform = "translate3d(" + nowX * -30 + "px," + y * 0.14 + "px,0)";
    frame.style.transform = "translate3d(" + nowX * 16 + "px," + nowY * 8 + "px,0)";
  }

  let last = 0;
  let running = false;
  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    gust *= Math.exp(-dt * 1.6);
    if (capeReady) drawCape(now);
    drawCrows(dt);
    drawStrike(dt);
    depth(dt);
    requestAnimationFrame(loop);
  }
  // Only runs while the hero is on screen
  new IntersectionObserver(function (entries) {
    const seen = entries[entries.length - 1].isIntersecting;
    if (seen === running) return;
    running = seen;
    if (seen) {
      last = performance.now();
      requestAnimationFrame(loop);
    }
  }).observe(hero);

  size();
  sizeStrike();
  flock(w * 0.62);
  window.addEventListener("resize", function () {
    size();
    sizeStrike();
  });
  window.addEventListener("scroll", drawTrail, { passive: true });
})();

(function () {
  // 1. Mobile navigation toggle
  const toggleBtn = document.getElementById("mobile-toggle");
  const mobileMenu = document.getElementById("mobile-menu");

  if (toggleBtn && mobileMenu) {
    toggleBtn.addEventListener("click", function () {
      const isOpen = mobileMenu.classList.toggle("open");
      toggleBtn.setAttribute("aria-expanded", String(isOpen));
      mobileMenu.setAttribute("aria-hidden", String(!isOpen));
    });

    mobileMenu.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        mobileMenu.classList.remove("open");
        toggleBtn.setAttribute("aria-expanded", "false");
        mobileMenu.setAttribute("aria-hidden", "true");
      });
    });
  }

  // Remember a manual TR/EN choice for the next visit
  document.querySelectorAll(".lang-link").forEach(function (link) {
    link.addEventListener("click", function () {
      try {
        localStorage.setItem("eques-lang", link.getAttribute("hreflang"));
      } catch (e) {}
    });
  });

  // 2. Oath counter: a shared, anonymous tally (no personal data is sent)
  const oath = document.getElementById("oath");
  if (oath) {
    const isTurkish = document.documentElement.lang === "tr";
    const API = "https://abacus.jasoncameron.dev/";
    const COUNTER = "eques-studio/divine-knight-oath";
    const STORE = "eques-oath-number";
    const GOALS = [10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];
    const el = function (id) {
      return document.getElementById("oath-" + id);
    };
    const text = isTurkish
      ? {
          first: "İlk yemini eden sen ol.",
          offline: "Sayaca şu an ulaşılamıyor.",
          goal: function (n) { return "Sıradaki hedef: " + n + " şövalye"; },
          hero: function (n) { return n + " şövalye hazır. Sen de katıl."; },
          opened: function (n) { return n + ". şövalye sensin ve bir sancak açtın!"; },
          unlocked: "Sancak açıldı",
          done: function (n) { return "Yeminin kabul edildi. " + n + ". şövalyesin."; },
          fail: "Yeminin sayılamadı. Birazdan tekrar dene.",
          sending: "Yeminin kaydediliyor…",
          sworn: "YEMİN EDİLDİ",
          share: "Divine Knight: Ascent of Wrath için yemin ettim. Sen hazır mısın?",
          copied: "Link kopyalandı. Arkadaşlarına gönder."
        }
      : {
          first: "Be the first to take the oath.",
          offline: "The counter can't be reached right now.",
          goal: function (n) { return "Next goal: " + n + " knights"; },
          hero: function (n) { return n + (n === "1" ? " knight is" : " knights are") + " ready. Join them."; },
          opened: function (n) { return "You are knight #" + n + " and you opened a banner!"; },
          unlocked: "Banner opened",
          done: function (n) { return "Your oath is sworn. You are knight #" + n + "."; },
          fail: "Your oath could not be counted. Please try again shortly.",
          sending: "Recording your oath…",
          sworn: "OATH SWORN",
          share: "I took the oath for Divine Knight: Ascent of Wrath. Are you ready?",
          copied: "Link copied. Send it to your friends."
        };
    const calm =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const label = el("label").dataset.label;
    let shown = 0;
    let known = false;

    const format = function (n) {
      return n.toLocaleString(isTurkish ? "tr-TR" : "en-US");
    };
    const saved = function () {
      try {
        return Number(localStorage.getItem(STORE)) || 0;
      } catch (e) {
        return 0;
      }
    };

    function show(total) {
      // Never step backwards if an older reply arrives late
      if (known && total < shown) return;
      const from = shown;
      openBanners(total, known);
      shown = total;
      known = true;
      el("number").hidden = total === 0;
      el("label").textContent =
        total === 0
          ? text.first
          : !isTurkish && total === 1
            ? "knight has taken the oath"
            : label;
      el("hero-count").hidden = total === 0;
      el("hero-count").textContent = text.hero(format(total));

      const goal = GOALS.find(function (g) { return g > total; });
      el("progress").hidden = !goal;
      if (goal) {
        el("goal").textContent = text.goal(format(goal));
        el("bar").style.width = Math.max(2, (total / goal) * 100) + "%";
      }

      if (calm || total === from) {
        el("number").textContent = format(total);
        return;
      }
      const start = performance.now();
      (function roll(now) {
        const t = Math.min(1, Math.max(0, (now - start) / 900));
        if (shown !== total) return;
        el("number").textContent = format(
          Math.round(from + (total - from) * (1 - Math.pow(1 - t, 3)))
        );
        if (t < 1) requestAnimationFrame(roll);
      })(start);
    }

    // Banners: art stays a silhouette until the shared total reaches its goal
    const banners = Array.from(document.querySelectorAll(".banner"));
    function openBanners(total, celebrateNew) {
      banners.forEach(function (banner) {
        if (banner.dataset.open || total < Number(banner.dataset.goal)) return;
        banner.dataset.open = "true";
        const art = new Image();
        art.onload = function () {
          const img = banner.querySelector("img");
          img.src = art.src;
          img.alt = banner.dataset.alt;
          banner.querySelector("strong").textContent = banner.dataset.title;
          banner.querySelector(".banner-text span").textContent = text.unlocked;
          banner.classList.add("is-open");
          if (celebrateNew && !calm) banner.classList.add("is-breaking");
        };
        art.onerror = function () {
          delete banner.dataset.open; // try again on the next refresh
        };
        art.src = banner.dataset.art;
      });
    }

    function call(action) {
      const abort = new AbortController();
      const timer = setTimeout(function () { abort.abort(); }, 10000);
      return fetch(API + action + "/" + COUNTER, {
        signal: abort.signal,
        cache: "no-store",
        referrerPolicy: "no-referrer"
      })
        .then(function (r) {
          if (action === "get" && r.status === 404) return { value: 0 };
          if (!r.ok) throw new Error("Counter replied " + r.status);
          return r.json();
        })
        .then(function (data) {
          if (typeof data.value !== "number") throw new Error("Bad counter reply");
          return data.value;
        })
        .finally(function () { clearTimeout(timer); });
    }

    function refresh() {
      call("get").then(show).catch(function () {
        if (!known) el("label").textContent = text.offline;
      });
    }

    function markSworn(number) {
      oath.classList.add("is-sworn");
      el("button").disabled = true;
      el("button").textContent = text.sworn;
      el("message").textContent = text.done(format(number));
      el("after").hidden = false;
    }

    function celebrate() {
      if (calm) return;
      oath.classList.add("is-striking");
      setTimeout(function () { oath.classList.remove("is-striking"); }, 1100);
      const box = el("button").getBoundingClientRect();
      const home = oath.getBoundingClientRect();
      for (let i = 0; i < 36; i++) {
        const spark = document.createElement("i");
        const angle = Math.random() * Math.PI * 2;
        const reach = 90 + Math.random() * 230;
        spark.className = "oath-spark";
        spark.style.left = box.left - home.left + box.width / 2 + "px";
        spark.style.top = box.top - home.top + box.height / 2 + "px";
        spark.style.setProperty("--x", Math.cos(angle) * reach + "px");
        spark.style.setProperty("--y", Math.sin(angle) * reach - 60 + "px");
        spark.style.animationDelay = Math.random() * 0.12 + "s";
        oath.appendChild(spark);
        setTimeout(function () { spark.remove(); }, 1500);
      }
    }

    el("button").addEventListener("click", function () {
      if (saved()) return markSworn(saved());
      el("button").disabled = true;
      el("message").textContent = text.sending;
      call("hit")
        .then(function (number) {
          try {
            localStorage.setItem(STORE, String(number));
          } catch (e) {
            // Private browsing: the oath still counts, it just isn't remembered
          }
          celebrate();
          show(number);
          markSworn(number);
          const opened = banners.some(function (banner) {
            return Number(banner.dataset.goal) === number;
          });
          if (opened) el("message").textContent = text.opened(format(number));
        })
        .catch(function () {
          el("button").disabled = false;
          el("message").textContent = text.fail;
        });
    });

    el("share").addEventListener("click", function () {
      const url = location.origin + location.pathname;
      if (navigator.share) {
        navigator.share({ text: text.share, url: url }).catch(function () {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(text.share + " " + url).then(
          function () { el("message").textContent = text.copied; },
          function () { el("message").textContent = url; }
        );
      } else {
        el("message").textContent = url;
      }
    });

    if (saved()) markSworn(saved());
    refresh();
    setInterval(function () {
      if (!document.hidden) refresh();
    }, 30000);
  }

  // 3. Subtle floating ember particles
  const canvas = document.getElementById("ember-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const prefersReducedMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReducedMotion) return;

  let width = 0;
  let height = 0;
  const embers = [];
  const EMBER_COUNT = 34;

  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  }

  function createEmber(randomY) {
    const isGold = Math.random() > 0.45;
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : height + Math.random() * 40,
      radius: 0.8 + Math.random() * 1.9,
      speedY: 0.25 + Math.random() * 0.55,
      age: Math.random() * 6,
      drift: (Math.random() - 0.5) * 0.35,
      alpha: 0.18 + Math.random() * 0.45,
      color: isGold ? "212, 175, 55" : "230, 57, 70"
    };
  }

  resize();
  for (let i = 0; i < EMBER_COUNT; i++) {
    embers.push(createEmber(true));
  }
  window.addEventListener("resize", resize);

  function tick() {
    ctx.clearRect(0, 0, width, height);
    for (let i = 0; i < embers.length; i++) {
      const e = embers[i];
      e.y -= e.speedY;
      e.x += e.drift;
      if (e.y < -12 || e.x < -20 || e.x > width + 20) {
        embers[i] = createEmber(false);
        continue;
      }
      // Flicker like a real ember, with a soft glow around the core
      e.age += 0.03;
      e.x += Math.sin(e.age) * 0.25;
      const alpha = e.alpha * (0.75 + 0.25 * Math.sin(e.age * 2.3));
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.radius * 3.2, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(" + e.color + ", " + alpha * 0.16 + ")";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(" + e.color + ", " + alpha + ")";
      ctx.fill();
    }
    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
})();

// Gameplay clip: plays only while on screen; muted until the visitor asks for sound
(function () {
  const video = document.querySelector(".clip-video");
  const button = document.querySelector(".clip-sound");
  if (!video || !button) return;

  function setMuted(muted) {
    video.muted = muted;
    button.textContent = muted ? "\uD83D\uDD07" : "\uD83D\uDD0A";
    const text = muted ? button.dataset.on : button.dataset.off;
    button.setAttribute("aria-label", text);
    button.title = text;
  }
  function play() { video.play().catch(function () {}); }

  setMuted(true);
  button.addEventListener("click", function () {
    setMuted(!video.muted);
    play();
  });

  let onScreen = false;
  // Start loading early, so a slow connection has a head start
  video.preload = "auto";
  // The browser may pause it on its own (tab switch, power saving): resume if still on screen
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && onScreen) play();
  });

  if (!("IntersectionObserver" in window)) { onScreen = true; play(); return; }
  new IntersectionObserver(function (entries) {
    // Only the newest entry is current: a fast scroll can queue several
    onScreen = entries[entries.length - 1].isIntersecting;
    if (onScreen) play();
    else video.pause();
  }, { threshold: 0.15 }).observe(video);
})();

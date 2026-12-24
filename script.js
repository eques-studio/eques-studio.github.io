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

  // 2. Focus email field when clicking JOIN CLOSED TEST CTA
  const navCta = document.getElementById("nav-cta");
  const emailInput = document.getElementById("notify-email");
  if (navCta && emailInput) {
    navCta.addEventListener("click", function () {
      setTimeout(function () {
        emailInput.focus();
      }, 350);
    });
  }

  // 3. Launch notify form: opens a prepared email to the studio (no server needed)
  const notifyForm = document.getElementById("notify");
  const feedback = document.getElementById("notify-feedback");
  const isTurkish = document.documentElement.lang === "tr";

  if (notifyForm && emailInput && feedback) {
    notifyForm.addEventListener("submit", function (event) {
      event.preventDefault();
      const value = emailInput.value.trim();
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!emailPattern.test(value)) {
        feedback.textContent = isTurkish
          ? "Lütfen geçerli bir e-posta adresi yaz."
          : "Please enter a valid email address.";
        feedback.className = "form-note error";
        emailInput.focus();
        return;
      }

      const subject = "Closed Test / Launch signup";
      const body =
        "Hi Eques Studio,\n\nPlease add me to the Divine Knight: Ascent of Wrath closed test and launch list.\n\nMy email: " +
        value;
      window.location.href =
        "mailto:equest.364@gmail.com?subject=" +
        encodeURIComponent(subject) +
        "&body=" +
        encodeURIComponent(body);

      feedback.textContent =
        isTurkish
        ? "Tamamlamak için e-posta uygulamanda gönder'e bas. Açılmadıysa equest.364@gmail.com adresine yaz."
        : "Press send in your email app to finish. Nothing opened? Write to equest.364@gmail.com.";
      feedback.className = "form-note success";
      emailInput.value = "";
    });
  }

  // 4. Subtle floating ember particles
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
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(" + e.color + ", " + e.alpha + ")";
      ctx.fill();
    }
    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
})();

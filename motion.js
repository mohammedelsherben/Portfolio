// Behaviour and motion. The page is complete and readable without this file.
(() => {
  const root = document.documentElement;
  const $ = (s) => document.querySelector(s);

  // ---------- Theme ----------
  const themeBtn = $("#theme-btn");
  function applyTheme(dark) {
    root.dataset.theme = dark ? "dark" : "light";
    themeBtn.setAttribute("aria-pressed", String(dark));
    $('meta[name="theme-color"]').content = dark ? "#0B1C1A" : "#F4FBFB";
  }
  applyTheme(root.dataset.theme === "dark");
  themeBtn.addEventListener("click", () => {
    const dark = root.dataset.theme !== "dark";
    applyTheme(dark);
    try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch {}
  });

  // ---------- Language: remember an explicit choice ----------
  $("[data-lang]").addEventListener("click", (e) => {
    document.cookie = `lang=${e.currentTarget.dataset.lang};path=/;max-age=31536000;samesite=lax`;
  });

  // ---------- Phone menu ----------
  const menuBtn = $(".menu-btn");
  function setMenu(open) {
    root.classList.toggle("menu-open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.textContent = open ? menuBtn.dataset.close : menuBtn.dataset.open;
  }
  menuBtn.addEventListener("click", () => setMenu(!root.classList.contains("menu-open")));
  $("#menu").addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && root.classList.contains("menu-open")) { setMenu(false); menuBtn.focus(); }
  });
  matchMedia("(min-width: 700px)").addEventListener("change", () => setMenu(false));

  // The bar is see-through over the green panel, solid once the page moves.
  const atTop = () => root.classList.toggle("at-top", scrollY < 24);
  atTop();
  addEventListener("scroll", atTop, { passive: true });

  // ---------- Cairo clock and year ----------
  const clock = $("[data-clock]");
  if (clock) {
  const time = clock.querySelector("time");
  const format = new Intl.DateTimeFormat(clock.dataset.clock === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
    timeZone: "Africa/Cairo", hour: "numeric", minute: "2-digit", hour12: clock.dataset.clock === "ar",
  });
  const tick = () => { time.textContent = format.format(new Date()); };
  tick();
  setInterval(tick, 10000);
  }
  $("[data-year]").textContent = new Date().getFullYear();

  // ---------- Agent demo (scripted simulation) ----------
  const log = $(".log");
  if (log) startDemo();

  function startDemo() {
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const demo = JSON.parse($("#scenarios").textContent);
  const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
  let run = 0;

  function message(kind, label) {
    const el = document.createElement("div");
    el.className = `msg ${kind}`;
    const who = el.appendChild(document.createElement("small"));
    who.textContent = label;
    log.append(el);
    return el.appendChild(document.createElement("p"));
  }

  async function play(index) {
    const id = ++run;
    const { user, steps, reply } = demo.list[index];
    document.querySelectorAll(".picks button").forEach((b, i) => b.setAttribute("aria-pressed", String(i === index)));
    const wait = async (ms) => { if (!still.matches) await sleep(ms); return id === run; };
    const type = async (el, text, ms) => {
      if (still.matches) { el.textContent = text; return true; }
      for (let i = 1; i <= text.length; i++) {
        el.textContent = text.slice(0, i);
        if (!(await wait(ms))) return false;
      }
      return true;
    };

    log.replaceChildren();
    if (!(await type(message("user", demo.you), user, 26)) || !(await wait(300))) return;
    const list = log.appendChild(document.createElement("ol"));
    list.className = "steps";
    for (const step of steps) {
      const li = list.appendChild(document.createElement("li"));
      li.textContent = step;
      if (!(await wait(650))) return;
      li.className = "done";
    }
    if (await wait(250)) await type(message("agent", demo.agent), reply, 20);
  }

  $(".picks").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (b) play(Number(b.dataset.i));
  });
  if (!still.matches) {
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      if (!run) play(0);
    }, { threshold: 0.5 });
    seen.observe(log);
  }
  }

  // ---------- Scroll motion ----------
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  gsap.to(".progress", { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: true } });

  const mm = gsap.matchMedia();

  // Smooth wheel scrolling, on large screens only.
  mm.add("(prefers-reduced-motion: no-preference) and (min-width: 900px)", () => {
    if (!window.Lenis) return;
    const lenis = new Lenis({ anchors: { offset: -80 } });
    const raf = (t) => lenis.raf(t * 1000);
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    return () => { gsap.ticker.remove(raf); lenis.destroy(); };
  });

  if ($(".front")) homeMotion();
  else caseMotion();
  document.fonts?.ready.then(() => ScrollTrigger.refresh());

  // ---------- Project pages ----------
  function caseMotion() {
    // The green panel drops in along its slant, then pulls back up while the picture scrolls away.
    mm.add("(prefers-reduced-motion: no-preference) and (min-width: 900px)", () => {
      gsap.from(".case-top .panel i", { yPercent: -40, duration: 1.2, ease: "power3.out" });
      gsap.to(".case-top .panel", {
        y: -220, x: 220 * Math.tan(Math.PI / 12) * (root.dir === "rtl" ? -1 : 1), ease: "none",
        scrollTrigger: { trigger: ".case-top", start: "top top", end: "bottom top", scrub: true },
      });
    });
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const from = root.dir === "rtl" ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)";
      if ($(".case-hero")) gsap.to(".case-hero img", {
        yPercent: 8, scale: 1.06, ease: "none", scrollTrigger: { trigger: ".case-hero", start: "top 20%", end: "bottom top", scrub: true },
      });
      gsap.from(".case-why section", {
        y: 50, opacity: 0, duration: 0.8, ease: "power2.out", stagger: 0.18, scrollTrigger: { trigger: ".case-why", start: "top 82%" },
      });
      gsap.from(".case-built dl > div", {
        "--rule": 0, duration: 0.9, ease: "power3.inOut", stagger: 0.12, scrollTrigger: { trigger: ".case-built dl", start: "top 82%" },
      });
      if ($(".case-hero")) gsap.utils.toArray(".case-pictures figure").forEach((el) => gsap.from(el, {
        clipPath: from, duration: 1.1, ease: "power3.inOut", scrollTrigger: { trigger: el, start: "top 80%" },
      }));
    });
  }

  // ---------- Home page ----------
  function homeMotion() {
    const rtl = root.dir === "rtl";
    // Sideways travel for a given drop, so the panel slides along its own 15-degree slant.
    const along = (y) => y * Math.tan(Math.PI / 12) * (rtl ? 1 : -1);

    // Signature moment: the green panel slides out from behind the portrait,
    // then comes down the same slant and opens behind the first project.
    // Large screens only: on small ones the text sits right in its path.
    mm.add("(prefers-reduced-motion: no-preference) and (min-width: 900px)", () => {
      const out = () => $(".front").offsetHeight;
      gsap.to(".front .panel", {
        y: out, x: () => along(out()), ease: "none",
        scrollTrigger: { trigger: ".front", start: "top top", end: "bottom top", scrub: true, invalidateOnRefresh: true },
      });
      const drop = () => -$(".lead").offsetHeight * 0.75;
      gsap.fromTo(".lead .panel", { y: drop, x: () => along(drop()), scaleX: 0.45 }, {
        y: 0, x: 0, scaleX: 1, ease: "none",
        scrollTrigger: { trigger: ".lead", start: "top 95%", end: "top 15%", scrub: true, invalidateOnRefresh: true },
      });
    });

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(".front .panel i", { yPercent: -45, duration: 1.2, ease: "power3.out" });
      gsap.from(".portrait img", { scale: 0.92, duration: 1.2, ease: "power3.out" });
      gsap.from(".lead figure", {
        y: 110, ease: "none", scrollTrigger: { trigger: ".lead", start: "top 95%", end: "top 25%", scrub: true },
      });

      gsap.from(".work-list li", {
        x: along(-60), opacity: 0, duration: 0.7, ease: "power3.out", stagger: 0.1, scrollTrigger: { trigger: ".work-list", start: "top 85%" },
      });
      gsap.from(".facts > div", {
        y: 45, opacity: 0, duration: 0.8, ease: "power2.out", stagger: 0.14, scrollTrigger: { trigger: ".facts", start: "top 85%" },
      });
      gsap.from(".story-cols > div", {
        y: 45, opacity: 0, duration: 0.8, ease: "power2.out", stagger: 0.14, scrollTrigger: { trigger: ".story-cols", start: "top 85%" },
      });
      // Pictures open along the slant, each from its own side.
      const full = "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)";
      const uncover = (el, fromStart) => {
        const left = rtl ? !fromStart : fromStart;
        gsap.fromTo(el, { clipPath: left ? "polygon(0% 0%, 0% 0%, -20% 100%, 0% 100%)" : "polygon(100% 0%, 100% 0%, 100% 100%, 120% 100%)" }, {
          clipPath: full, duration: 1.1, ease: "power3.inOut", clearProps: "clipPath", scrollTrigger: { trigger: el, start: "top 80%" },
        });
      };
      uncover(".work-rad .shot", true);
      uncover(".work-studio .shot", false);
      gsap.from(".work-iron .wide img", {
        scale: 1.12, ease: "none", scrollTrigger: { trigger: ".work-iron", start: "top bottom", end: "bottom center", scrub: true },
      });
      gsap.from(".work-iron .inset", {
        y: 90, opacity: 0, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: ".work-iron .inset", start: "top 90%" },
      });
      gsap.utils.toArray(".phones figure").forEach((el, i) => gsap.fromTo(el, { y: i ? 70 : -20 }, {
        y: i ? -40 : 30, ease: "none", scrollTrigger: { trigger: ".phones", start: "top bottom", end: "bottom top", scrub: true },
      }));
      gsap.from(".service-cols > div", {
        opacity: 0, y: 50, duration: 0.8, ease: "power2.out", stagger: 0.15, scrollTrigger: { trigger: ".service-cols", start: "top 80%" },
      });
      gsap.from(".process ol", {
        "--line": 0, ease: "none", scrollTrigger: { trigger: ".process ol", start: "top 80%", end: "bottom 50%", scrub: true },
      });
      gsap.from(".main-links li", {
        x: rtl ? 60 : -60, opacity: 0, duration: 0.8, ease: "power3.out", stagger: 0.12, scrollTrigger: { trigger: ".contact", start: "top 65%" },
      });
    });
  }
})();

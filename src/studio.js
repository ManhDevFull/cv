(() => {
  const root = document.getElementById("top");
  const find = (selector) => root.querySelector(selector);
  const all = (selector) => Array.from(root.querySelectorAll(selector));
  const stage = find(".stage"),
    track = find(".track"),
    desk = find(".desk");
  const intros = all(".mobile-intro");
  const slides = all(".slide"),
    cases = find(".cases");
  const laptop = find(".laptop"),
    badge = find(".badge");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const motion = find("[data-motion]");
  const readout = find(".readout b"),
    status = find("[data-states]");
  const states = status.dataset.states.split("|"),
    logs = all(".log");
  const meter = find(".meter span"),
    title = find(".title"),
    hanger = find(".hanger");
  let index = -1,
    distance,
    zoom,
    shift,
    frame = 0,
    last = -1;
  const clamp = (n) => Math.min(1, Math.max(0, n));
  const pad = (n) => String(n).padStart(2, "0");
  function show(n) {
    if (n === index) return;
    const hadFocus =
      document.activeElement === laptop ||
      slides[index]?.contains(document.activeElement);
    index = n;
    slides.forEach((slide, i) => {
      slide.hidden = i !== n;
      intros[i].hidden = slide.hidden;
    });

    cases.hidden = n < 0;
    laptop.hidden = n >= 0;
    stage.dataset.view = n < 0 ? "studio" : "work";
    if (n >= 0)
      find(".cases span").textContent = pad(n + 1) + " / " + pad(slides.length);
    if (hadFocus)
      (n < 0 ? laptop : slides[n].querySelector("button")).focus({
        preventScroll: true,
      });
  }
  // Keep the projected screen and the desk on the same plane throughout the push-in.
  function paint() {
    frame = 0;
    const progress = clamp(window.scrollY / distance);
    if (progress === last) return;
    last = progress;
    const t = reduced.matches
      ? Number(progress === 1)
      : progress * progress * (3 - 2 * progress);
    desk.classList.toggle("zoomed", t === 1);
    desk.style.transform =
      t === 1
        ? "none"
        : "translate3d(0," +
          shift * t +
          "px,0) scale(" +
          (1 + (zoom - 1) * t) +
          ")";
    const fade = clamp(t * 3);
    hanger.style.opacity = 1 - fade;
    title.style.opacity = 1 - fade;
    title.style.translate = "0 " + -fade * 25 + "%";
    hanger.style.translate = "0 " + -fade * 110 + "%";
    hanger.inert = fade === 1;
    const pct = Math.floor(progress * 100);
    readout.textContent = pct + "%";
    meter.style.transform = "scaleX(" + progress + ")";
    status.textContent =
      states[pct === 100 ? 3 : pct >= 55 ? 2 : pct > 0 ? 1 : 0];
    logs.forEach((line, i) => {
      line.style.visibility = pct >= [18, 48, 80][i] ? "visible" : "hidden";
    });
    if (progress > 0.1)
      slides[0].querySelectorAll("img[loading=lazy]").forEach((img) => {
        img.loading = "eager";
      });
    if (progress === 1 && index < 0) show(0);
    if (progress < 1 && index >= 0) show(-1);
  }
  function resize() {
    const w = stage.clientWidth,
      h = stage.clientHeight;
    desk.classList.remove("zoomed");
    const width = desk.offsetWidth,
      screen = width * (572 / 1672);
    distance = Math.max(1, (track.offsetHeight - h) * 0.6);
    zoom = Math.max(1, Math.min(w * 0.91, h * 1.15) / screen);
    const center = h * (w / h < 0.8 ? 0.46 : 0.465);
    shift = center - (desk.offsetTop + desk.offsetHeight * (518 / 941 - 0.5));
    desk.style.setProperty("--final-width", width * zoom + "px");
    desk.style.setProperty("--final-center", center + "px");
    last = -1;
    paint();
  }
  function go(top) {
    window.scrollTo({ top, behavior: reduced.matches ? "instant" : "smooth" });
  }
  const home = () => go(0);
  const work = () => {
    if (index > 0) show(0);
    go(Math.ceil(distance) + 1);
  };
  const next = () => (index < 0 ? work() : show((index + 1) % slides.length));
  const back = () =>
    index < 0 ? home() : show((index + slides.length - 1) % slides.length);
  find(".next").onclick = next;
  find(".prev").onclick = back;
  all("[data-home]").forEach(
    (el) =>
      (el.onclick = (e) => {
        e.preventDefault();
        el.closest("dialog")?.close();
        home();
      }),
  );
  all("[data-work]").forEach(
    (el) =>
      (el.onclick = (e) => {
        e.preventDefault();
        if (el.classList.contains("hint") && index >= 0) go(track.offsetHeight);
        else work();
      }),
  );
  window.addEventListener(
    "scroll",
    () => {
      if (!frame) frame = requestAnimationFrame(paint);
    },
    { passive: true },
  );
  window.addEventListener("resize", resize);
  reduced.addEventListener("change", resize);
  resize();
  all("[data-panel]").forEach(
    (el) =>
      (el.onclick = (e) => {
        e.preventDefault();
        const dialog = document.getElementById(el.dataset.panel);
        dialog.showModal();
        dialog.scrollTop = 0;
        if (el === badge) dialog.querySelector(".launch").click();
      }),
  );
  all("dialog").forEach((panel) => {
    panel.querySelector(".close").onclick = () => panel.close();
    panel.onclick = (e) => {
      const rect = panel.getBoundingClientRect();
      if (
        e.target === panel &&
        (e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom)
      )
        panel.close();
    };
  });
  all(".device").forEach((widget) => {
    const launch = widget.querySelector(".launch");
    const status = widget.querySelector("output");
    const turns = widget.querySelector(".turns");
    const panel = widget.closest("dialog");
    launch.onclick = async () => {
      if (launch.hidden) return;
      const request = new AbortController();
      launch.hidden = true;
      status.textContent = widget.dataset.loading;
      const canvas = document.createElement("canvas");
      canvas.tabIndex = 0;
      canvas.ariaLabel = turns.querySelector("span").textContent;
      widget.prepend(canvas);
      function close() {
        request.abort();
        canvas.remove();
        turns.hidden = true;
        launch.hidden = false;
        status.textContent = "";
      }
      panel.addEventListener("close", close, { once: true });
      function fail() {
        if (request.signal.aborted) return;
        close();
        status.textContent = widget.dataset.error;
      }
      try {
        const viewer = await import(root.dataset.viewer);
        if (request.signal.aborted) return;
        await viewer.present(canvas, panel, request.signal, fail);
        if (request.signal.aborted) return;
        status.textContent = "";
        turns.hidden = false;
        canvas.focus({ preventScroll: true });
      } catch {
        fail();
      }
    };
  });
  motion.onclick = () => {
    const paused = stage.classList.toggle("paused");
    motion.ariaLabel = paused ? motion.dataset.play : motion.dataset.pause;
    motion.setAttribute("aria-pressed", String(paused));
  };
  find(".paper").onpointerenter = () => {
    if (!reduced.matches && !stage.classList.contains("paused")) {
      badge.animate(
        [
          { rotate: "0deg" },
          { rotate: "-6deg" },
          { rotate: "4deg" },
          { rotate: "-2deg" },
          { rotate: "0deg" },
        ],
        { duration: 1650, easing: "ease-out" },
      );
    }
  };
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      stage.classList.toggle("offscreen", !entry.isIntersecting);
    }).observe(stage);
  }
  window.addEventListener("keydown", (e) => {
    if (
      find("dialog[open]") ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      e.repeat ||
      stage.getBoundingClientRect().bottom < innerHeight * 0.5
    )
      return;
    if (e.key === "ArrowRight") next();
    if (e.key === "ArrowLeft") back();
    if (e.key === "Escape") home();
  });
  let start;
  stage.addEventListener(
    "touchstart",
    (e) => {
      start =
        e.touches.length === 1 && !find("dialog[open]") ? e.touches[0] : null;
    },
    { passive: true },
  );
  stage.addEventListener(
    "touchend",
    (e) => {
      if (!start || find("dialog[open]")) return;
      const dx = start.clientX - e.changedTouches[0].clientX,
        dy = start.clientY - e.changedTouches[0].clientY;
      start = null;
      if (Math.abs(dy) >= Math.abs(dx)) return;
      const delta = dx;
      if (Math.abs(delta) < 40) return;
      if (e.cancelable) e.preventDefault();
      if (delta > 0) next();
      else back();
    },
    { passive: false },
  );
})();

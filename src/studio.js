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
    mobileBuild = find(".mobile-build"),
    status = find("[data-states]");
  const states = status.dataset.states.split("|"),
    logs = all(".log");
  const meter = find(".meter span"),
    title = find(".title"),
    hanger = find(".hanger");
  const canvas = find(".move");
  const context = canvas.getContext("2d", { alpha: false });
  const screen = find(".display");
  const info = find(".case-info");
  const corners = desk.dataset.camera.split(",").map((n) => Number(n) / 100000);
  const last = corners.length / 8 - 1;
  const sx = corners.at(-6) - corners.at(-8);
  const sy = corners.at(-1) - corners.at(-7);
  screen.style.width = sx * 100 + "%";
  screen.style.height = sy * 100 + "%";
  const film = document.createElement("video");
  film.muted = true;
  film.playsInline = true;
  film.preload = "auto";
  let index = -1,
    distance,
    width,
    height,
    startWidth,
    endWidth,
    startY,
    endY;
  let requested = 0,
    currentPercent = -1,
    tour = 0,
    playback = null,
    decoded = -1,
    shown = -1,
    frame = 0,
    seeking = 0,
    loaded = false,
    failed = false;
  const clamp = (n) => Math.min(1, Math.max(0, n));
  const pad = (n) => String(n).padStart(2, "0");
  function show(n) {
    if (index === n) return;
    const hadFocus =
      document.activeElement === laptop ||
      slides[index]?.contains(document.activeElement);
    index = n;
    slides.forEach((slide, i) => {
      slide.hidden = i !== n;
      intros[i].hidden = slide.hidden;
    });
    info.hidden = n !== 0;
    cases.hidden = n < 0;
    laptop.hidden = n >= 0;
    stage.dataset.view = n < 0 ? "studio" : "work";
    if (n >= 0)
      find(".cases span").textContent = pad(n + 1) + " / " + pad(slides.length);
    if (hadFocus)
      (n < 0 ? laptop : slides[n].querySelector("button,a")).focus({
        preventScroll: true,
      });
  }
  // Map a rectangular HTML surface onto the projected display in this Blender frame.
  function project(i) {
    const [x0, y0, x1, y1, x2, y2, x3, y3] = corners.slice(i * 8, i * 8 + 8);
    // At the front view keep fine type on whole pixels, out of the 3D layer.
    if (i === last) {
      screen.style.transform =
        "translate(" +
        Math.round(x0 * width) +
        "px," +
        Math.round(y0 * height) +
        "px)";
      return;
    }
    const dx1 = x1 - x2,
      dx2 = x3 - x2,
      dx3 = x0 - x1 + x2 - x3;
    const dy1 = y1 - y2,
      dy2 = y3 - y2,
      dy3 = y0 - y1 + y2 - y3;
    const det = dx1 * dy2 - dx2 * dy1;
    const g = (dx3 * dy2 - dx2 * dy3) / det,
      h = (dx1 * dy3 - dx3 * dy1) / det;
    const matrix = [
      (x1 - x0 + g * x1) / sx,
      ((y1 - y0 + g * y1) * height) / (width * sx),
      0,
      g / (width * sx),
      ((x3 - x0 + h * x3) * width) / (height * sy),
      (y3 - y0 + h * y3) / sy,
      0,
      h / (height * sy),
      0,
      0,
      1,
      0,
      x0 * width,
      y0 * height,
      0,
      1,
    ];
    screen.style.transform = "matrix3d(" + matrix.join(",") + ")";
  }
  function display(i) {
    if (i === shown) return;
    shown = i;
    const t = i / last,
      eased = t * t * (3 - 2 * t);
    const scale = (startWidth + (endWidth - startWidth) * eased) / width;
    const dy = startY + (endY - startY) * eased;
    desk.style.transform =
      i === last
        ? "translate(" +
          Math.round(-width / 2) +
          "px," +
          Math.round(dy - height / 2) +
          "px)"
        : "translate3d(-50%,calc(-50% + " + dy + "px),0) scale(" + scale + ")";
    desk.classList.toggle("zoomed", i === last);
    canvas.hidden = i === 0 || i === last;
    project(i);
    const fade = clamp(t * 3.3);
    title.style.opacity = hanger.style.opacity = 1 - fade;
    title.style.translate = "0 " + -fade * 32 + "%";
    hanger.style.translate = "0 " + -fade * 112 + "%";
    hanger.inert = fade === 1;
  }
  function build(pct) {
    readout.textContent = pct + "%";
    meter.style.transform = "scaleX(" + pct / 100 + ")";
    status.textContent =
      states[pct === 100 ? 4 : pct >= 84 ? 3 : pct >= 44 ? 2 : pct > 0 ? 1 : 0];
    mobileBuild.hidden = pct < 30 || pct === 100;
    if (!mobileBuild.hidden)
      mobileBuild.querySelector("span").textContent =
        status.textContent + " · " + readout.textContent;
    logs.forEach((line) => {
      line.style.visibility =
        pct >= Number(line.dataset.at) ? "visible" : "hidden";
    });
    if (pct > 0) {
      slides[0].querySelectorAll("img[loading=lazy]").forEach((img) => {
        img.loading = "eager";
      });
    }
    if (pct === 100 && index < 0) show(0);
    if (pct !== 100 && index >= 0) show(-1);
  }
  function loadFilm() {
    if (
      film.src ||
      reduced.matches ||
      navigator.connection?.saveData ||
      !context ||
      !film.canPlayType("video/mp4")
    )
      return;
    const compact =
      Math.max(startWidth, endWidth) * devicePixelRatio < 1700 ||
      stage.clientWidth < 650 ||
      navigator.connection?.effectiveType === "3g";
    film.src =
      compact && desk.dataset.compact && !desk.dataset.film.startsWith("data:")
        ? desk.dataset.compact
        : desk.dataset.film;
    // Some mobile browsers defer video data indefinitely in low power mode.
    setTimeout(() => {
      if (!loaded && !failed) usePosters();
    }, 2200);
  }
  // Coalesce scroll events while a seek is pending. Only paint complete frames:
  // the canvas and the screen transform are committed in the same browser task.
  function seek() {
    if (
      !loaded ||
      playback ||
      seeking ||
      requested === decoded ||
      requested === 0 ||
      requested === last ||
      failed ||
      reduced.matches
    )
      return;
    seeking = requested;
    film.currentTime = ((seeking + 0.25) * film.duration) / (last + 1);
  }
  film.addEventListener("loadeddata", () => {
    canvas.width = film.videoWidth;
    canvas.height = film.videoHeight;
    loaded = true;
    failed = false;
    seek();
  });
  film.addEventListener("seeked", () => {
    // Keep the frame number we requested, since browsers may round currentTime.
    const i = seeking;
    seeking = 0;
    if (
      !i ||
      !requested ||
      requested === last ||
      reduced.matches ||
      failed ||
      playback
    )
      return;
    decoded = i;
    context.drawImage(film, 0, 0);
    display(decoded);
    seek();
  });
  function usePosters() {
    failed = true;
    paint();
  }
  film.addEventListener("error", usePosters);
  const poster = new Image();
  function prepare() {
    if (!poster.src) poster.src = "/studio-front.webp";
    loadFilm();
  }
  function paint() {
    frame = 0;
    if (playback) return;
    const progress = clamp(window.scrollY / distance);
    const target = Math.floor(progress * last);
    let nextFrame = target;
    // Bridge discrete mouse-wheel steps without taking over native scrolling.
    const gap = target - requested;
    if (
      !tour &&
      !reduced.matches &&
      !failed &&
      shown >= 0 &&
      Math.abs(gap) > 1 &&
      Math.abs(gap) < last * 0.2
    ) {
      nextFrame = requested + Math.sign(gap) * Math.ceil(Math.abs(gap) * 0.35);
      frame = requestAnimationFrame(paint);
    }
    const pct = Math.floor(
      (nextFrame === target ? progress : nextFrame / last) * 100,
    );
    if (pct !== currentPercent) {
      currentPercent = pct;
      build(pct);
    }
    if (nextFrame === requested && shown >= 0 && !failed) return;
    requested = nextFrame;
    if (requested > 0 && requested < last) prepare();
    if (requested === 0 || requested === last) display(requested);
    else if (failed || !film.src || reduced.matches)
      display(pct < 25 ? 0 : last);
    else {
      if (shown < 0) display(decoded > 0 ? decoded : 0);
      if (decoded === requested) display(decoded);
      else seek();
    }
  }
  function resize() {
    const w = stage.clientWidth,
      h = stage.clientHeight;
    const portrait = w / h < 0.85;
    startWidth = portrait
      ? Math.min(1.68 * w, 1.27 * h)
      : Math.min(1.66 * h, Math.max(1.35 * h, w));
    endWidth = Math.min(1.365 * w, 1.56 * h);
    startY = h * (portrait ? 0.605 : 0.5);
    endY = h * (portrait ? 0.46 : 0.467);
    desk.style.width = endWidth + "px";
    width = parseFloat(getComputedStyle(desk).width);
    height = (width * 5) / 8;
    distance = Math.max(1, (track.offsetHeight - h) * 0.6);
    shown = -1;
    paint();
  }
  stage.addEventListener("wheel", prepare, { once: true, passive: true });
  for (const el of all("[data-work]"))
    el.addEventListener("pointerdown", prepare, { once: true, passive: true });
  function cancelTour() {
    if (tour) cancelAnimationFrame(tour);
    tour = 0;
    if (playback) {
      clearTimeout(playback.timeout);
      film.cancelVideoFrameCallback(playback.callback);
      film.onended = null;
      playback = null;
      film.pause();
      if (!frame) frame = requestAnimationFrame(paint);
    }
  }
  for (const event of [
    "pointerdown",
    "wheel",
    "touchstart",
    "keydown",
    "resize",
  ])
    window.addEventListener(event, cancelTour, { passive: true });
  reduced.addEventListener("change", cancelTour);
  // Decode sequentially on a full forward trip. Manual scrolling and reverse
  // motion still seek to the exact frame chosen by the visitor.
  function playForward(top) {
    const trip = {};
    playback = trip;
    const resume = () => {
      if (playback === trip) go(top, false);
    };
    function present(now, { mediaTime }) {
      if (playback !== trip) return;
      const i = Math.round((mediaTime * (last + 1)) / film.duration);
      if (loaded && !film.seeking && i > 0 && i < last) {
        decoded = requested = i;
        context.drawImage(film, 0, 0);
        display(i);
        currentPercent = Math.floor((100 * i) / last);
        build(currentPercent);
        window.scrollTo({
          top: Math.ceil((distance * i) / last),
          behavior: "instant",
        });
        clearTimeout(trip.timeout);
        trip.timeout = setTimeout(resume, 500);
      }
      trip.callback = film.requestVideoFrameCallback(present);
    }
    film.onended = () => {
      cancelTour();
      window.scrollTo({ top, behavior: "instant" });
    };
    trip.timeout = setTimeout(resume, 700);
    trip.callback = film.requestVideoFrameCallback(present);
    film.currentTime = 0;
    film.playbackRate = 1.5;
    film.play().catch(resume);
  }
  function go(top, allowPlayback = true) {
    cancelTour();
    const start = window.scrollY;
    if (reduced.matches || Math.max(start, top) > distance + 2) {
      window.scrollTo({
        top,
        behavior: reduced.matches ? "instant" : "smooth",
      });
      return;
    }
    if (
      allowPlayback &&
      start === 0 &&
      top >= distance &&
      !failed &&
      film.src &&
      film.requestVideoFrameCallback
    ) {
      playForward(top);
      return;
    }
    // The rendered camera path already eases in and out.
    const duration = Math.max(220, (2667 * Math.abs(top - start)) / distance);
    const begin = performance.now();
    function step(now) {
      const t = clamp((now - begin) / duration);
      window.scrollTo({ top: start + (top - start) * t, behavior: "instant" });
      tour = t < 1 ? requestAnimationFrame(step) : 0;
    }
    tour = requestAnimationFrame(step);
  }
  const home = () => go(0);
  const work = () => {
    prepare();
    if (index > 0) show(0);
    // An instant jump lands halfway into the static part of the track. This
    // gives the browser room to scroll a focused project control into view.
    const hold = track.offsetHeight - stage.clientHeight - distance;
    go(Math.ceil(distance + (reduced.matches ? hold / 2 : 0)) + 1);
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

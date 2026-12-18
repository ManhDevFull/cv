import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

let model: ArrayBuffer | undefined;

function printCard(panel: HTMLElement) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 1024;
  const ink = canvas.getContext("2d")!;
  ink.fillStyle = "#f9f7ee";
  ink.fillRect(0, 0, 768, 1024);
  ink.fillStyle = "#123d2c";
  ink.fillRect(0, 0, 768, 330);
  ink.fillStyle = "#fff";
  ink.font = "900 204px Tight, Arial";
  ink.fillText("NTM.", 50, 238);
  ink.fillStyle = "#142b20";
  ink.font = "bold 76px Tight, Arial";
  ink.fillText(panel.querySelector("h2")!.textContent!, 50, 480, 668);
  ink.font = "500 43px Tight, Arial";
  ink.fillText(panel.querySelector("strong")!.textContent!, 50, 570, 668);
  ink.fillRect(50, 635, 665, 3);
  ink.font = "bold 44px Tight, Arial";
  ink.fillText(
    panel.querySelector("a[href^='mailto']")!.getAttribute("href")!.slice(7),
    50,
    749,
    668,
  );
  for (let i = 50; i < 715; i += 10)
    ink.fillRect(i, 837, 2 + ((i * 7) % 9), 105);
  return new T.CanvasTexture(canvas);
}

function disposeMeshes(scene: T.Object3D) {
  scene.traverse((object) => {
    if (!(object instanceof T.Mesh)) return;
    object.geometry.dispose();
    for (const material of Array.isArray(object.material)
      ? object.material
      : [object.material]) {
      material.map?.dispose();
      material.dispose();
    }
  });
}

export async function present(
  canvas: HTMLCanvasElement,
  panel: HTMLDialogElement,
  signal: AbortSignal,
  failed: () => void,
) {
  const widget = canvas.parentElement!;
  const low =
    matchMedia("(max-width:700px)").matches ||
    navigator.hardwareConcurrency <= 4;
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: !low,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, low ? 1.25 : 1.7));
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-3, 3, 3, -3, 0.1, 40);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0,
    visible = true;
  const controls = { signal };
  signal.addEventListener(
    "abort",
    () => {
      cancelAnimationFrame(frame);
      disposeMeshes(scene);
      renderer.dispose();
      renderer.forceContextLoss();
    },
    { once: true },
  );
  canvas.addEventListener(
    "webglcontextlost",
    (e) => {
      e.preventDefault();
      failed();
    },
    controls,
  );
  if (!model) {
    const file = await fetch(widget.dataset.model!, { signal });
    if (!file.ok) throw Error("Device unavailable");
    model = await file.arrayBuffer();
  }
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const library = (await loader.parseAsync(model.slice(0), "")).scene;
  if (signal.aborted) {
    disposeMeshes(library);
    return;
  }
  const type = widget.dataset.object!;
  const badge = type === "Badge",
    phone = type === "Phone";
  const device = library.getObjectByName(type)!;
  const support = new T.Group();
  scene.add(support);
  support.add(device);
  disposeMeshes(library);
  const screen = badge
    ? printCard(panel)
    : await new T.TextureLoader().loadAsync(widget.dataset.image!);
  if (signal.aborted) {
    screen.dispose();
    return;
  }
  screen.colorSpace = T.SRGBColorSpace;
  screen.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  // In glTF, the Blender desk's vertical axis is Y and the front is +Z.
  const pitch = Math.PI / 18;
  const hingeToCenter = 1.265;
  const glassOffset = 0.038;
  const [w, h, y, z] = badge
    ? [1.995, 2.63, -0.085, 0.025]
    : phone
      ? [1.54, 3.14, 0, 0.105]
      : [
          3.916,
          2.39,
          -1.044 +
            hingeToCenter * Math.cos(pitch) +
            glassOffset * Math.sin(pitch),
          -0.08 -
            hingeToCenter * Math.sin(pitch) +
            glassOffset * Math.cos(pitch),
        ];
  const display = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: screen }),
  );
  display.position.set(0, y, z);
  if (!badge && !phone) display.rotation.x = -pitch;
  device.add(display);
  device.traverse((o) => {
    if (o instanceof T.Mesh && o.material.name === "Acrylic") {
      Object.assign(o.material, {
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        roughness: 0.13,
      });
    }
  });
  // Suspension is at the strap, above the card's centre of gravity.
  if (badge) {
    device.position.y = -3.18;
    support.position.y = 2.78;
  }
  if (!badge && !phone) device.position.z = -1;
  const lamp = new T.DirectionalLight(0xfff5df, 1.8);
  lamp.position.set(3, 5, 4);
  const rim = new T.DirectionalLight(0xd5fff0, 2.5);
  rim.position.set(-4, 2, -1);
  scene.add(lamp, rim, new T.HemisphereLight(0xffffff, 0xaeceba, 2));
  camera.position.z = 12;
  const startYaw = badge ? -0.18 : phone ? -0.36 : 0.28;
  let yaw = startYaw,
    tilt = badge ? -0.06 : phone ? -0.1 : 0.19;
  let angle = badge && !reduced.matches ? 0.12 : 0,
    speed = 0,
    previous = 0;
  function draw(time: number) {
    frame = 0;
    if (signal.aborted || !visible || document.hidden) return;
    const dt = Math.min(0.035, (time - previous) / 1000);
    previous = time;
    if (!dragging && Math.abs(angle) + Math.abs(speed) > 0.002) {
      speed += (-42 * angle - 5 * speed) * dt;
      angle += speed * dt;
      queue();
    }
    support.rotation.set(tilt, yaw, angle);
    renderer.render(scene, camera);
  }
  function queue() {
    if (!frame && !signal.aborted && visible && !document.hidden)
      frame = requestAnimationFrame(draw);
  }
  function size() {
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    const aspect = width / height;
    camera.top = Math.max(
      badge ? 2.28 : phone ? 1.96 : 2.2,
      (badge ? 1.7 : phone ? 1.35 : 3.4) / aspect,
    );
    camera.bottom = -camera.top;
    camera.right = camera.top * aspect;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    queue();
  }
  let dragging = false,
    x = 0,
    y0 = 0;
  function turn(delta: number) {
    yaw = T.MathUtils.clamp(yaw + delta, -1.28, 1.28);
    if (badge && !reduced.matches)
      angle = T.MathUtils.clamp(angle - delta * 0.7, -0.32, 0.32);
    queue();
  }
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      dragging = true;
      x = e.clientX;
      y0 = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    },
    controls,
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (!dragging) return;
      tilt = T.MathUtils.clamp(
        tilt + (e.clientY - y0) * 0.006,
        badge || phone ? -0.35 : 0.08,
        0.57,
      );
      turn((e.clientX - x) * 0.008);
      x = e.clientX;
      y0 = e.clientY;
    },
    controls,
  );
  canvas.addEventListener(
    "lostpointercapture",
    () => {
      dragging = false;
      queue();
    },
    controls,
  );
  canvas.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        turn(e.key === "ArrowRight" ? 0.23 : -0.23);
      }
    },
    controls,
  );
  widget
    .querySelectorAll<HTMLButtonElement>("[data-turn]")
    .forEach((button) => {
      button.addEventListener(
        "click",
        () => turn(Number(button.dataset.turn)),
        controls,
      );
    });
  const observer = new ResizeObserver(size);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    queue();
  });
  observer.observe(canvas);
  visibility.observe(canvas);
  document.addEventListener("visibilitychange", queue, controls);
  signal.addEventListener(
    "abort",
    () => {
      observer.disconnect();
      visibility.disconnect();
    },
    { once: true },
  );
  size();
}

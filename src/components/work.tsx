import { camera } from "@/data/camera";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  Terminal,
  X,
} from "lucide-react";
import { Viewer } from "./viewer";
import { projects, copy, type Language } from "@/data/portfolio";

const status = {
  vi: ["Sẵn sàng", "Nạp giao diện", "Biên dịch", "Xuất trang", "Hoàn tất"],
  en: ["Ready", "Loading UI", "Compiling", "Rendering", "Complete"],
  ru: ["Подготовка", "Загрузка", "Сборка", "Экспорт", "Готово"],
};

function BuildScreen({ lang }: { lang: Language }) {
  const labels = status[lang];
  return (
    <button className="laptop" data-work="" aria-label={copy[lang].hint}>
      <span className="terminal-title">
        <i />
        <i />
        <i />
        <span>matix / web — build</span>
        <Terminal />
      </span>
      <span className="code">
        <span className="command">
          <strong>~/matix</strong>{" "}
          <b>
            <ChevronRight />
          </b>{" "}
          npm run build
          <span className="cursor" />
        </span>
        <span className="log" data-at="10">
          tsc -b &amp;&amp; vite build
        </span>
        <span className="log" data-at="21">
          <em>import</em> {"{ createRoot }"} <em>from</em>{" "}
          <b>&apos;react-dom/client&apos;</b>
        </span>
        <span className="log" data-at="32">
          <em>import</em> App <em>from</em> <b>&apos;./App.tsx&apos;</b>
        </span>
        <span className="log" data-at="42">
          <em>const</em> root = document.<strong>getElementById</strong>(
          <b>&apos;root&apos;</b>)!
        </span>
        <span className="log" data-at="50">
          <strong>createRoot</strong>(root).<strong>render</strong>(
          <em>&lt;App /&gt;</em>)
        </span>
        <span className="log" data-at="64">
          <Check /> TypeScript
        </span>
        <span className="log" data-at="74">
          <Check /> assets / HomePage
        </span>
        <span className="log" data-at="86">
          <Check /> dist / index.html
        </span>
        <span className="log" data-at="95">
          <Check /> https://matix.ntmanh.io.vn
        </span>
      </span>
      <span className="readout">
        <span data-states={labels.join("|")}>{labels[0]}</span>
        <b>0%</b>
      </span>
      <span className="meter">
        <span />
      </span>
    </button>
  );
}

export function Showreel({ lang }: { lang: Language }) {
  const t = copy[lang];
  return (
    <div
      className="desk"
      data-camera={camera}
      data-film="/studio-motion.mp4"
      data-compact="/studio-small.mp4"
    >
      <canvas className="move" width="1" height="1" aria-hidden="true" hidden />
      <div className="display">
        <BuildScreen lang={lang} />
        {projects.map((p) =>
          p.id === "matix" ? (
            <article className="slide matix" key={p.id} hidden>
              <a
                className="landing"
                href={p.site}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Matix · matix.ntmanh.io.vn"
              >
                <span>
                  <Check /> 100% <b>matix.ntmanh.io.vn</b>
                  <ArrowUpRight />
                </span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  alt="Matix — Plan once. Show up daily."
                  src="/matix-site.webp"
                  srcSet="/matix-512.webp 512w, /matix-1248.webp 1248w, /matix-site.webp 3592w"
                  sizes="min(96vw, 110svh)"
                  loading="lazy"
                  decoding="async"
                />
              </a>
            </article>
          ) : (
            <article className={"slide " + p.id} key={p.id} hidden>
              <div>
                <small>{p.type}</small>
                <h2>{p.name}</h2>
                <p>{p.intro[lang]}</p>
                <button data-panel={p.id}>
                  {t.details} <ArrowUpRight />
                </button>
                <a href={p.link} data-home={p.id === "ntm" ? "" : undefined}>
                  {p.id === "ntm" ? t.back : p.platform} <ArrowUpRight />
                </a>
              </div>
              <div className="shots">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={"/" + p.id + ".webp"}
                  alt={p.name}
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </article>
          ),
        )}
      </div>
    </div>
  );
}

export function CaseNotes({ lang }: { lang: Language }) {
  const t = copy[lang];
  return (
    <>
      <div className="mobile-build" aria-hidden="true" hidden>
        <strong>~/matix</strong> <ChevronRight /> npm run build
        <span />
      </div>
      {projects.map((p) => (
        <div key={p.id} className="mobile-intro" hidden>
          <strong>{p.role}</strong>
          <p>{p.intro[lang]}</p>
        </div>
      ))}
      <section className="cases" aria-label={t.work} hidden>
        <button className="prev" aria-label={t.prev}>
          <ArrowLeft />
        </button>
        <span aria-live="polite">01 / 04</span>
        <button className="case-info" data-panel="matix">
          {t.details}
          <ArrowUpRight />
        </button>
        <button className="next" aria-label={t.next}>
          <ArrowRight />
        </button>
      </section>
      {projects.map((p) => (
        <dialog key={p.id} id={p.id} aria-labelledby={p.id + "-title"}>
          <small>
            {p.period}
            {p.period.endsWith("—") ? " " + t.now : ""}
          </small>
          <h2 id={p.id + "-title"}>{p.name}</h2>
          <strong>{p.role}</strong>
          <Viewer lang={lang} id={p.id} />
          <p>{p.detail[lang]}</p>
          <p className="stack">{p.tech.join(" · ")}</p>
          {p.site && (
            <p>
              <a href={p.site} target="_blank" rel="noopener noreferrer">
                matix.ntmanh.io.vn <ArrowUpRight />
              </a>
            </p>
          )}
          <a href={p.link} data-home={p.id === "ntm" ? "" : undefined}>
            {p.id === "ntm" ? t.back : p.platform} <ArrowUpRight />
          </a>
          <button className="close" aria-label={t.close}>
            <X />
          </button>
        </dialog>
      ))}
    </>
  );
}

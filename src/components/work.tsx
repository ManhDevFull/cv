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
  vi: ["Chuẩn bị", "Nạp giao diện", "Biên dịch", "Hoàn tất", "Dự án tiêu biểu"],
  en: ["Ready", "Loading UI", "Compiling", "Complete", "Featured project"],
  ru: ["Подготовка", "Загрузка", "Сборка", "Готово", "Избранный проект"],
};

export function Showreel({ lang }: { lang: Language }) {
  const t = copy[lang];
  const labels = status[lang];
  return (
    <div className="desk">
      <div className="display">
        <button className="laptop" data-work="" aria-label={t.hint}>
          <span className="terminal-title">
            <i />
            <i />
            <i />
            <span>matix — terminal</span>
            <Terminal />
          </span>
          <span className="code">
            <span>
              <strong>~/matix</strong>{" "}
              <b>
                <ChevronRight />
              </b>{" "}
              npm run build
              <span className="cursor" />
            </span>
            <span className="log">
              <Check /> src/app/index.tsx
            </span>
            <span className="log">
              <Check /> assets/android
            </span>
            <span className="log">
              <Check /> Matix · Android
            </span>
          </span>
          <span className="readout">
            <span data-states={labels.slice(0, 4).join("|")}>{labels[0]}</span>
            <b>0%</b>
          </span>
          <span className="meter">
            <span />
          </span>
        </button>
        {projects.map((p, i) => (
          <article className={"slide " + p.id} key={p.id} hidden>
            <div>
              <small>
                {i === 0 ? (
                  <>
                    <Check /> 100% · {labels[4]}
                  </>
                ) : (
                  p.type
                )}
              </small>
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
              {(p.id === "matix" ? ["matix-plan", "matix"] : [p.id]).map(
                (frame) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={frame}
                    src={"/" + frame + ".webp"}
                    alt={p.name}
                    loading="lazy"
                    decoding="async"
                  />
                ),
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function CaseNotes({ lang }: { lang: Language }) {
  const t = copy[lang];
  return (
    <>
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

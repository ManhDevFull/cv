import {
  ArrowDown,
  ArrowUpRight,
  Download,
  Languages,
  Phone,
  Pause,
  Play,
  X,
} from "lucide-react";
import { Resume } from "./resume";
import { Viewer } from "./viewer";
import { readFileSync } from "node:fs";
import Script from "next/script";
import { profile, skills, copy, type Language } from "@/data/portfolio";
import { Showreel, CaseNotes } from "./work";

const controller = readFileSync("src/studio.js", "utf8");

export function Portfolio({ lang }: { lang: Language }) {
  const t = copy[lang];
  return (
    <main id="top" data-viewer="/viewer.js">
      <a className="skip" href="#resume">
        {t.profile} <ArrowDown />
      </a>
      <div className="track">
        <div className="stage" data-view="studio">
          <Showreel lang={lang} />
          <div className="title">
            <h1 aria-label={profile.name}>NGUYEN THANH MANH</h1>
            <div className="script">Product Builder</div>
          </div>
          <div className="hanger">
            <button
              className="badge"
              data-panel="profile"
              aria-label={t.profile + " · " + profile.name}
            >
              <span className="paper">
                <span className="id-header">
                  NTM<span>.</span>
                  <small>2026</small>
                </span>
                <span className="id-name">{profile.name}</span>
                <span className="id-role">FULL-STACK &amp; MOBILE</span>
                <span className="barcode" />
                <span className="id-mail">{profile.email}</span>
              </span>
            </button>
          </div>
          <nav aria-label="Portfolio">
            <a className="logo" href="#top" data-home="" aria-label={t.back}>
              NTM<span>.</span>
            </a>
            <a className="tag" href="#experience" data-work="">
              {t.work}
            </a>
            <a className="tag" href="#resume">
              {t.profile}
            </a>
            <a
              className="tag contact-tag"
              href={"mailto:" + profile.email}
              data-panel="contact"
            >
              {t.contact}
            </a>
            <a
              className="tag cv-tag"
              href="/nguyen-thanh-manh-cv.pdf"
              download="Nguyen-Thanh-Manh-CV.pdf"
            >
              {t.cv} <Download />
            </a>
          </nav>
          <button className="hint" data-work="">
            <ArrowDown />
            <span>{t.hint}</span>
            <span>{t.profile}</span>
          </button>
          <div className="tools">
            <button data-panel="language" aria-label={t.language}>
              <Languages />
              {lang.toUpperCase()}
            </button>
            <button
              data-motion=""
              data-pause={t.pause}
              data-play={t.play}
              aria-label={t.pause}
            >
              <Pause />
              <Play />
            </button>
          </div>
          <CaseNotes lang={lang} />
        </div>
      </div>
      <Resume lang={lang} />
      <dialog id="profile" aria-labelledby="person">
        <small>INDEPENDENT PRODUCT BUILDER</small>
        <h2 id="person">{profile.name}</h2>
        <strong>{profile.role}</strong>
        <Viewer lang={lang} id="profile" />
        <p>{profile.bio[lang]}</p>
        <p>{profile.objective[lang]}</p>
        <h3>{t.education}</h3>
        <p>
          2023 — {t.now} · {profile.school[lang]}
          <br />
          {profile.degree[lang]} · GPA 3.2/4.00
        </p>
        <h3>{t.skills}</h3>
        <dl>
          {skills.map(([label, list]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{list}</dd>
            </div>
          ))}
        </dl>
        <a href={"mailto:" + profile.email}>
          {profile.email} <ArrowUpRight />
        </a>
        <button className="close" aria-label={t.close}>
          <X />
        </button>
      </dialog>
      <dialog id="contact" aria-labelledby="mail">
        <small>
          {profile.name} / {t.location}
        </small>
        <h2 id="mail">{t.greeting}</h2>
        {profile.phone && (
          <p>
            <a href={"tel:" + profile.phone.replaceAll(" ", "")}>
              <Phone /> {profile.phone}
            </a>
          </p>
        )}
        <a href={"mailto:" + profile.email}>
          {profile.email} <ArrowUpRight />
        </a>
        <button className="close" aria-label={t.close}>
          <X />
        </button>
      </dialog>
      <dialog id="language" aria-label={t.language}>
        {Object.entries({ vi: "Tiếng Việt", en: "English", ru: "Русский" }).map(
          ([code, label]) => (
            <a href={"/" + code + "/"} lang={code} key={code}>
              {label}
            </a>
          ),
        )}
        <button className="close" aria-label={t.close}>
          <X />
        </button>
      </dialog>
      <noscript>
        <style>
          {
            ".track{height:100svh}.tools,.hanger,.hint,.display,.history button{display:none}"
          }
        </style>
      </noscript>
      {process.env.NODE_ENV === "development" ? (
        <Script id="studio-controls">{controller}</Script>
      ) : (
        <script dangerouslySetInnerHTML={{ __html: controller }} />
      )}
    </main>
  );
}

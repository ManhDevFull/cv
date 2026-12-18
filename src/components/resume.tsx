import {
  ArrowUp,
  ArrowUpRight,
  Phone,
  Mail,
  MapPin,
  Download,
  ChevronDown,
} from "lucide-react";
import {
  profile,
  skills,
  copy,
  projects,
  type Language,
} from "@/data/portfolio";

const labels = {
  vi: [
    "Quá trình phát triển",
    "Xem dự án",
    "Đã phát hành trên Google Play",
    "Dự án nhóm",
    "Dự án cá nhân",
  ],
  en: [
    "Experience & education",
    "Explore project",
    "Released on Google Play",
    "Team project",
    "Personal project",
  ],
  ru: [
    "Опыт и образование",
    "О проекте",
    "Опубликовано в Google Play",
    "Командный проект",
    "Личный проект",
  ],
};
export function Resume({ lang }: { lang: Language }) {
  const t = copy[lang];
  const [history, more, play, team, solo] = labels[lang];
  const order = ["matix", "ntm", "vertex", "adam"];
  return (
    <>
      <section id="resume" className="resume" aria-labelledby="resume-title">
        <header>
          <small>{t.location}</small>
          <a href="/nguyen-thanh-manh-cv.pdf" download>
            {t.cv} <Download />
          </a>
        </header>
        <div className="story">
          <div>
            <h2 id="resume-title">{profile.name}</h2>
            <h3>{profile.role}</h3>
            <small>Independent Product Builder</small>
          </div>
          <div>
            <p className="lead">{profile.bio[lang]}</p>
            <p>{profile.objective[lang]}</p>
          </div>
        </div>
        <div className="history" id="experience">
          <h2>{history}</h2>
          <ol>
            {projects
              .slice()
              .sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
              .map((p) => (
                <li key={p.id}>
                  <div>
                    <small>
                      {p.period}
                      {p.period.endsWith("—") ? " " + t.now : ""}
                    </small>
                    <span>
                      {p.id === "matix" ? play : p.id === "ntm" ? solo : team}
                    </span>
                  </div>
                  <div>
                    <h3>{p.name}</h3>
                    <strong>{p.role}</strong>
                    <p>{p.intro[lang]}</p>
                    <details>
                      <summary>
                        <ChevronDown />
                        {more}
                      </summary>
                      <p>{p.detail[lang]}</p>
                      <p>{p.tech.join(" · ")}</p>
                      {p.site && (
                        <p>
                          <a
                            href={p.site}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            matix.ntmanh.io.vn <ArrowUpRight />
                          </a>
                        </p>
                      )}
                      <a
                        href={p.link}
                        data-home={p.id === "ntm" ? "" : undefined}
                      >
                        {p.id === "ntm" ? t.back : p.platform} <ArrowUpRight />
                      </a>
                    </details>
                  </div>
                  <button
                    data-panel={p.id}
                    aria-label={t.details + " · " + p.name}
                  >
                    <ArrowUpRight />
                  </button>
                </li>
              ))}
            <li>
              <div>
                <small>2023 — {t.now}</small>
                <span>{t.education}</span>
              </div>
              <div>
                <h3>{profile.school[lang]}</h3>
                <p>{profile.degree[lang]} · GPA 3.2/4.00</p>
              </div>
            </li>
          </ol>
        </div>
        <div className="technologies">
          <h2>{t.skills}</h2>
          <dl>
            {skills.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <footer className="footer" id="contact-info">
        <div className="contact-row">
          <a className="logo" href="#top" data-home="" aria-label={t.back}>
            NTM<span>.</span>
          </a>
          <address>
            <span>
              <MapPin />
              {t.location}
            </span>
            {profile.phone && (
              <a href={"tel:" + profile.phone.replaceAll(" ", "")}>
                <Phone />
                {profile.phone}
              </a>
            )}
            <a href={"mailto:" + profile.email}>
              <Mail />
              {profile.email}
            </a>
          </address>
          <a className="up" href="#top" aria-label={t.back} data-home="">
            <ArrowUp />
          </a>
        </div>
        <div className="legal">
          <span>© 2026 Copyright by Nguyen Thanh Manh</span>
          <span>{profile.role}</span>
        </div>
      </footer>
    </>
  );
}

import Image from "next/image";
import Link from "next/link";
import { getPortfolioData } from "@/lib/portfolio";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { profile, projects } = await getPortfolioData();
  const initials = profile.full_name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <main>
      <header className="site-header">
        <a className="brand" href="#home" aria-label={`${profile.full_name} home`}>
          <span className="brand-mark">V</span>
          <span>{profile.full_name}</span>
        </a>
        <nav className="main-nav" aria-label="Main navigation">
          <a href="#work">Work</a>
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
        </nav>
        <a className="header-cta" href="#contact">
          Let&apos;s talk <span aria-hidden="true">↗</span>
        </a>
      </header>

      <section className="hero section-wrap" id="home">
        <div className="hero-copy">
          <div className="eyebrow"><span className="status-dot" /> AVAILABLE FOR WHAT&apos;S NEXT</div>
          <h1>
            Building for
            <br />
            <span className="muted-heading">the </span>
            <span className="accent-heading">curious.</span>
          </h1>
          <p className="hero-intro">
            Hey, I&apos;m             <strong>{profile.full_name}</strong> — a {profile.role} who
            loves turning thoughtful ideas into useful things for the web.
          </p>
          <div className="hero-actions">
            <a className="button button-primary" href="#work">
              Explore my work <span aria-hidden="true">↓</span>
            </a>
            <a className="text-link" href="#about">A little about me <span aria-hidden="true">↗</span></a>
          </div>
          <div className="hero-footnote">
            <span>BASED IN INDIA</span>
            <span className="footnote-line" />
            <span>OPEN TO OPPORTUNITIES</span>
          </div>
        </div>

        <div className="portrait-stage" aria-label={`${profile.full_name}'s profile`}>
          <div className="portrait-orbit orbit-one" />
          <div className="portrait-orbit orbit-two" />
          <div className="portrait-glow" />
          <div className="portrait-card">
            {profile.avatar_url ? (
              <Image
                className="portrait-image"
                src={profile.avatar_url}
                alt={profile.full_name}
                width={420}
                height={520}
                unoptimized
                priority
              />
            ) : (
              <div className="portrait-placeholder">
                <span className="portrait-initials">{initials || "VP"}</span>
                <span className="portrait-placeholder-label">YOUR PHOTO GOES HERE</span>
              </div>
            )}
            <div className="portrait-caption">
              <span className="caption-dot" />
              <span>Currently creating</span>
              <span className="caption-sparkle">✳</span>
            </div>
          </div>
          <div className="floating-note note-top"><span>✳</span> ALWAYS LEARNING</div>
          <div className="floating-note note-bottom"><span>01</span> CURIOSITY FIRST</div>
          <div className="portrait-cross cross-one">+</div>
          <div className="portrait-cross cross-two">+</div>
        </div>
      </section>

      <div className="ticker" aria-label="Developer, designer, lifelong learner">
        <div className="ticker-track">
          {Array.from({ length: 2 }).map((_, index) => (
            <span className="ticker-group" key={index} aria-hidden={index === 1}>
              <span>DEVELOPER</span><i>✳</i><span>PROBLEM SOLVER</span><i>✳</i>
              <span>LIFELONG LEARNER</span><i>✳</i><span>IDEA TO INTERFACE</span><i>✳</i>
            </span>
          ))}
        </div>
      </div>

      <section className="work-section section-wrap" id="work">
        <div className="section-heading">
          <div>
            <div className="eyebrow section-eyebrow">01 / SELECTED WORK</div>
            <h2>Things I&apos;ve <span className="accent-heading">made.</span></h2>
          </div>
          <p>Small ideas, real-world problems, and plenty of learning along the way.</p>
        </div>
        {projects.length ? (
          <div className="project-grid">
            {projects.map((project, index) => (
              <article className={`project-card project-card-${(index % 3) + 1}`} key={project.id}>
                <div className="project-art">
                  {project.image_url ? (
                    <Image
                      className="project-image"
                      src={project.image_url}
                      alt=""
                      width={760}
                      height={520}
                      unoptimized
                    />
                  ) : (
                    <div className="project-art-shape" aria-hidden="true">
                      <span className="art-window"><i /><i /><i /><b /></span>
                      <span className="art-orb" />
                      <span className="art-label">A LITTLE BIT OF<br />GOOD THINKING.</span>
                    </div>
                  )}
                  <span className="project-number">{String(index + 1).padStart(2, "0")}</span>
                </div>
                <div className="project-info">
                  <div className="project-title-line">
                    <h3>{project.title}</h3>
                    <span>{project.featured ? "FEATURED" : "PROJECT"}</span>
                  </div>
                  <p>{project.description}</p>
                  <div className="project-bottom">
                    <div className="tag-list">
                      {project.tags.map((tag) => <span className="skill-tag" key={tag}>{tag}</span>)}
                    </div>
                    <div className="project-links">
                      {project.live_url && <a href={project.live_url} target="_blank" rel="noreferrer">Live ↗</a>}
                      {project.source_url && <a href={project.source_url} target="_blank" rel="noreferrer">Code ↗</a>}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-projects">
            <div className="empty-icon">✳</div>
            <div>
              <h3>The next build is on its way.</h3>
              <p>Projects will show up here as soon as I add them. Check back soon.</p>
            </div>
            <Link href="/admin" className="text-link">Add a project <span aria-hidden="true">↗</span></Link>
          </div>
        )}
      </section>

      <section className="about-section" id="about">
        <div className="section-wrap about-inner">
          <div className="about-label">
            <div className="eyebrow section-eyebrow">02 / A LITTLE ABOUT ME</div>
            <span className="about-star" aria-hidden="true">✳</span>
          </div>
          <div className="about-content">
            <h2>Good work starts<br />with <span className="accent-heading">good questions.</span></h2>
            <p>{profile.bio}</p>
            <div className="skills-block">
              <span className="skills-label">THINGS I WORK WITH</span>
              <div className="tag-list">
                {profile.skills.length ? profile.skills.map((skill) => (
                  <span className="skill-tag" key={skill}>{skill}</span>
                )) : <span className="skills-empty">A growing list — more coming soon.</span>}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="contact-section section-wrap" id="contact">
        <div className="eyebrow section-eyebrow">03 / HAVE A GOOD ONE IN MIND?</div>
        <div className="contact-row">
          <h2>Let&apos;s make<br /><span className="accent-heading">it happen.</span></h2>
          <div className="contact-side">
            <p>I&apos;m always up for a thoughtful conversation, a new challenge, or a really good idea.</p>
            {profile.email ? (
              <a className="button button-primary" href={`mailto:${profile.email}`}>
                Say hello <span aria-hidden="true">↗</span>
              </a>
            ) : (
              <p className="contact-hint">Contact details coming soon.</p>
            )}
            <div className="social-links">
              {profile.github_url && <a href={profile.github_url} target="_blank" rel="noreferrer">GitHub ↗</a>}
              {profile.linkedin_url && <a href={profile.linkedin_url} target="_blank" rel="noreferrer">LinkedIn ↗</a>}
            </div>
          </div>
        </div>
      </section>

      <footer className="site-footer">
        <a className="brand footer-brand" href="#home"><span className="brand-mark">V</span><span>{profile.full_name}</span></a>
        <span>MADE WITH CURIOSITY · {new Date().getFullYear()}</span>
        <Link href="/admin">ADMIN ↗</Link>
      </footer>
    </main>
  );
}

import { DetailIcon } from "@/components/DetailIcon.tsx";
import { Faq } from "@/components/Faq.tsx";
import { InterestForm } from "@/components/InterestForm.tsx";
import { HeroDeadline } from "@/components/HeroDeadline.tsx";
import { Logo } from "@/components/Logo.tsx";
import { DayFigure, RobotFigure, TrackFigure } from "@/components/RuleFigures.tsx";
import { SensorLab } from "@/components/SensorLab.tsx";
import { SiteFooter } from "@/components/SiteFooter.tsx";
import { SiteHeader } from "@/components/SiteHeader.tsx";
import { TapeLine } from "@/components/TapeLine.tsx";
import { TrackScene } from "@/components/TrackScene.tsx";
import { AWAITING, CONTACT, DESIGN_SCORE, INTEREST_FORM, MAX_TEAM, ORGANIZERS, PRICE_PER_PERSON, RULES, RULES_DATE, TENTATIVE_DATES, VENUE, type EventDetail } from "@/content/event.ts";
import { interestState } from "@/lib/interest.ts";

const Details = ({ items }: { items: EventDetail[] }) => <dl className="details">{items.map((d) => <div key={d.label}><DetailIcon name={d.icon} /><dt>{d.label}</dt><dd>{d.value}</dd></div>)}</dl>;

export default function Page() {
  return (
    <>
      <a className="skip-link" href="#main">Skip to the content</a>
      <SiteHeader />
      <main id="main">
        <section className="hero" id="top" aria-labelledby="title">
          <TrackScene />
          <div className="hero-words">
            <h1 id="title">Line Following Robot Competition</h1>
            <p className="hero-lead">Can your robot hold the line with nobody at the controls?</p>
            <p>For middle and high school students, at {VENUE}. Enter alone or in a team of up to {MAX_TEAM}, for ${PRICE_PER_PERSON}&nbsp;a&nbsp;person.</p>
            <div className="actions">
              <a className="button button-large button-bright" href="#registration">How to enter</a>
              <a className="button button-large button-clear" href="#dates">See the dates</a>
            </div>
            <HeroDeadline atBuild={interestState(Date.now(), INTEREST_FORM)} />
          </div>
          <div className="hero-clubs">
            <p>Organized by</p>
            <ul>
              {[ORGANIZERS.fsla, ORGANIZERS.arduino].map((o) => <li key={o.id}><Logo organizer={o} size={56} decorative /><span>{o.name}</span></li>)}
            </ul>
          </div>
        </section>

        <TapeLine>
          <section className="section" id="overview" aria-labelledby="overview-title">
            <div className="intro">
              <h2 id="overview-title">One line, five sensors, no driver</h2>
              <p>A line-following robot reads the floor many times a second. Each reading tells it where the line is, and it speeds up or slows down each wheel to stay on track. Try it: you move the robot, it decides how to steer.</p>
            </div>
            <SensorLab />
            <p className="small-print">Like the real track, this one is a black line on white. The robots and the curves on this page are only examples.</p>
          </section>

          <div className="crossing" data-cross />

          <section className="section" id="dates" aria-labelledby="dates-title">
            <div className="intro">
              <h2 id="dates-title">Three stops to race day</h2>
              <p>The competition date is tentative. It&apos;s only final when this page says so.</p>
            </div>
            <ol className="stops">
              <li><strong>{INTEREST_FORM.closesText}</strong><h3>Interest form closes</h3><p>Filling it in doesn&apos;t register you.</p></li>
              <li><strong>After winter break</strong><h3>Official registration expected</h3><p>The opening day isn&apos;t set yet.</p></li>
              <li data-tentative><strong>{TENTATIVE_DATES}</strong><h3>Competition, tentative</h3><p>At {VENUE}. The organizers are considering these dates, and other spring dates too.</p></li>
            </ol>
          </section>

          <div className="crossing" data-cross />

          <section className="section" id="rules" aria-labelledby="rules-title">
            <div className="intro">
              <h2 id="rules-title">The rules</h2>
              <p>Your robot has to find a black line on white fabric and follow it by itself, without leaving the competition area. Rules as of {RULES_DATE}. A few points are still awaiting confirmation. You&apos;ll find them at the end of this section.</p>
            </div>
            {RULES.map((group) => (
              <div className="rule-group" key={group.title} data-figure={group.figure}>
                <h3>{group.title}</h3>
                {group.figure === "track" && <TrackFigure />}
                {group.figure === "robot" && <RobotFigure />}
                {group.figure === "day" && <ol className="day">{group.items.map((d) => d.step && <li key={d.label}><DayFigure step={d.step} /><div><h4>{d.label}</h4><p>{d.value}</p></div></li>)}</ol>}
                <Details items={group.items.filter((d) => !d.step)} />
              </div>
            ))}
            <div className="rule-group">
              <h3>Design score, up to 30 points</h3>
              <div>
                <p>Each team answers a quick questionnaire about its robot. There are three categories, worth up to 10 points each. How the score counts toward the awards is awaiting confirmation.</p>
                <div className="faq scores">
                  {DESIGN_SCORE.map(({ category, rows }) => (
                    <details key={category}>
                      <summary><span>{category}</span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12" /><path className="plus" d="M10 4v12" /></svg></summary>
                      <table>
                        <caption className="hidden">{category}: points and what they mean</caption>
                        <thead><tr><th scope="col">Points</th><th scope="col">What it means</th></tr></thead>
                        <tbody>{rows.map(([level, points, meaning]) => <tr key={points}><th scope="row">{points}</th><td><strong>{level}.</strong> {meaning}</td></tr>)}</tbody>
                      </table>
                    </details>
                  ))}
                </div>
              </div>
            </div>
            <div className="awaiting">
              <h3>Awaiting organizer confirmation</h3>
              <p>We&apos;d rather leave these blank than guess.</p>
              <ul>{AWAITING.map((d) => <li key={d.label}><DetailIcon name={d.icon} />{d.label}</li>)}</ul>
            </div>
          </section>

          <div className="crossing" data-cross />

          <section className="section" id="registration" aria-labelledby="registration-title">
            <div className="intro">
              <h2 id="registration-title">How to enter</h2>
              <p>There are two separate forms. Only the second one registers you.</p>
            </div>
            <ol className="entry">
              <li><InterestForm atBuild={interestState(Date.now(), INTEREST_FORM)} /></li>
              <li>
                <div className="step-head"><h3>Official registration</h3><span className="status" data-state="later">Not open yet</span></div>
                <p>This is the form that will register you.</p>
                <ol className="steps">
                  <li><strong>Choose how you compete.</strong> By yourself, or in a team of up to {MAX_TEAM}.</li>
                  <li><strong>Fill in the form</strong> when it opens.</li>
                  <li><strong>Pay ${PRICE_PER_PERSON} for each person.</strong> How to pay will be posted here.</li>
                </ol>
                <p className="step-date">Expected after winter break</p>
                <p className="step-note">The link will be posted here when it opens.</p>
              </li>
            </ol>
            <div className="cost">
              <div>
                <h3>${PRICE_PER_PERSON} a person</h3>
                <p>The total depends on how many people are on the team, and the price is subject to change. How to pay is awaiting confirmation. This website takes no payments.</p>
              </div>
              <table>
                <caption className="hidden">Total cost by number of people</caption>
                <thead className="hidden"><tr><th scope="col">People</th><th scope="col">Total</th></tr></thead>
                <tbody>
                  {Array.from({ length: MAX_TEAM }, (_, i) => i + 1).map((n) => (
                    <tr key={n}><th scope="row">{n === 1 ? "By yourself" : `Team of ${n}`}</th><td>${n * PRICE_PER_PERSON}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="crossing" data-cross />

          <section className="section" id="questions" aria-labelledby="questions-title">
            <h2 id="questions-title">Questions and answers</h2>
            <Faq />
          </section>

          <section className="section contact" id="contact" aria-labelledby="contact-title">
            <h2 id="contact-title">Contact</h2>
            {CONTACT ? <p><a href={CONTACT.href}>{CONTACT.label}</a></p> : <p>A public contact for the organizers is awaiting confirmation. It will be posted here.</p>}
          </section>

          <div className="crossing" data-cross />
        </TapeLine>

        <section className="finish" aria-labelledby="finish-title">
          <svg className="finish-tape" aria-hidden="true">
            {["tape-edge", "tape-road", "tape-line"].map((name) => <line key={name} className={name} x1="50%" x2="50%" y1="0" y2="100%" />)}
          </svg>
          <div className="finish-line" data-finish aria-hidden="true" />
          <h2 id="finish-title">Ready to put your robot to the test?</h2>
          <a className="button button-large button-bright" href="#registration">How to enter</a>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

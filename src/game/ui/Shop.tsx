import { Link } from "react-router";
import { Page } from "../../ui/Page";
import { startJob } from "../engine";
import { jobs, type Job } from "../jobs";
import { earnedBy, isUnlocked, levelOf, levels, xpOf } from "../progress";
import type { PartId } from "../parts";
import { BenchDirt, PartArt, TopShell } from "./art";
import { useProgress } from "./ProgressContext";

export function Stars({ count }: { count: number }) {
  return (
    <span className="stars" role="img" aria-label={`${count} of 3 stars`}>
      {[1, 2, 3].map((n) => (
        <svg key={n} viewBox="0 0 24 24" data-on={n <= count}>
          <path d="m12 2 3 6.6 7.2.8-5.4 4.8 1.5 7.1L12 17.7 5.7 21.3l1.5-7.1L1.8 9.4 9 8.6z" />
        </svg>
      ))}
    </span>
  );
}

function JobPicture({ job }: { job: Job }) {
  const state = startJob(job);
  return (
    <svg className="shop-laptop" viewBox="0 -6 360 406" aria-hidden="true">
      <TopShell />
      {(["screen", "keyboard", "touchpad", "port"] as PartId[]).map((part) => (
        <g key={part}>
          <PartArt part={part} />
          {state.job.dirty[part] && <BenchDirt part={part} kind={state.job.dirty[part]} />}
        </g>
      ))}
    </svg>
  );
}

export function Shop() {
  const { progress } = useProgress();
  const xp = xpOf(progress);
  const level = levelOf(xp);
  const next = levels[level + 1];
  const start = levels[level]!.xp;
  const firstOpen = jobs.findIndex((job) => !progress.stars[job.id]);
  const current = jobs[firstOpen === -1 ? jobs.length - 1 : firstOpen]!;

  return (
    <Page title="Repair Quest">
      <section className="rank" aria-label="Your progress">
        <p>
          <strong>{levels[level]!.title}</strong>
          <span>
            {xp} XP{next ? `, ${next.xp - xp} to ${next.title}` : ""}
          </span>
        </p>
        <span className="progress-track" aria-hidden="true">
          <span style={{ width: `${next ? ((xp - start) / (next.xp - start)) * 100 : 100}%` }} />
        </span>
        <p>${earnedBy(progress)} earned</p>
      </section>

      <section className="on-bench" aria-labelledby="on-bench">
        <JobPicture job={current} />
        <div className="ticket">
          <h2 id="on-bench">{current.title}</h2>
          <p className="says">“{current.says}”</p>
          <p>
            {current.customer}, {current.machine.model}. Pays ${current.pay}.
          </p>
          <Link className="game-button big" to={`/job/${current.id}`}>
            {firstOpen === -1 ? "Play it again" : "Start this job"}
          </Link>
        </div>
      </section>

      <section aria-labelledby="all-jobs">
        <h2 id="all-jobs">All jobs</h2>
        <ol className="job-list">
          {jobs.map((job, index) => {
            const open = isUnlocked(progress, index);
            const stars = progress.stars[job.id];
            return (
              <li key={job.id} data-locked={!open}>
                {open ? <Link to={`/job/${job.id}`}>{job.title}</Link> : <span>{job.title}</span>}
                {stars ? <Stars count={stars} /> : <span className="job-state">{open ? `$${job.pay}` : "Locked"}</span>}
              </li>
            );
          })}
        </ol>
      </section>
      <p className="shop-note">
        The game simplifies how laptops look inside. For a real one, follow your exact model's manual.
      </p>
    </Page>
  );
}

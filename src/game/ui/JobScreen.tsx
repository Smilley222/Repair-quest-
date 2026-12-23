import { useEffect, useReducer, useRef, useState } from "react";
import { Link, Navigate, useParams } from "react-router";
import { NotFound } from "../../screens/NotFound";
import { Page } from "../../ui/Page";
import { commandInfo } from "../commands";
import { missingChecks, nextStep, readyToHandBack, reduce, starsFor, startJob, type Action, type JobState } from "../engine";
import { jobs, type Job } from "../jobs";
import { partIds, parts, type PartId } from "../parts";
import { isUnlocked, xpOf } from "../progress";
import { Bench } from "./Bench";
import { CloseUp } from "./CloseUp";
import { useProgress } from "./ProgressContext";
import { Stars } from "./Shop";
import { isMuted, setMuted, sounds } from "./sound";
import { Terminal } from "./Terminal";

type Place = "terminal" | "bench";

function Coach({ state, place, go }: { state: JobState; place: Place; go: (place: Place) => void }) {
  const [revealed, setRevealed] = useState("");
  if (state.job.coach === "none") return null;
  const step = nextStep(state);
  const showCommand = step.command && (state.job.coach === "full" || revealed === step.command);
  return (
    <div className="coach">
      <p role="status">
        <strong>Next:</strong> {step.text}
        {showCommand && (
          <>
            . Type <code>{step.command}</code>
          </>
        )}
      </p>
      {step.command && !showCommand && place === "terminal" && (
        <button type="button" className="text-button" onClick={() => setRevealed(step.command!)}>
          Show the command
        </button>
      )}
      {step.where !== place && !(step.where === "terminal" && !step.command) && (
        <button type="button" className="text-button narrow-only" onClick={() => go(step.where)}>
          Go to the {step.where}
        </button>
      )}
    </div>
  );
}

function GiveUp({ act }: { act: (action: Action) => void }) {
  return (
    <button type="button" className="game-button quiet-button give-up" onClick={() => act({ type: "give-up" })}>
      I give up, just tell me (costs a star)
    </button>
  );
}

function Clues({ state, act, onClose }: { state: JobState; act: (action: Action) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  const { clues } = state.job;
  return (
    <dialog ref={dialog} className="closeup diagnose" aria-labelledby="clues-title" onClose={onClose}>
      <header>
        <h2 id="clues-title">
          Clue {state.clues} of {clues.length}
        </h2>
        <button type="button" className="game-button quiet-button" onClick={() => dialog.current?.close()}>
          Keep looking
        </button>
      </header>
      <ol className="clues" aria-live="polite">
        {clues.slice(0, state.clues).map((clue) => (
          <li key={clue}>{clue}</li>
        ))}
      </ol>
      {state.clues < clues.length && (
        <button type="button" className="game-button" onClick={() => act({ type: "clue" })}>
          Next clue
        </button>
      )}
      <GiveUp
        act={(action) => {
          act(action);
          dialog.current?.close();
        }}
      />
    </dialog>
  );
}

function Diagnose({ act, onClose }: { act: (action: Action) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  return (
    <dialog ref={dialog} className="closeup diagnose" aria-labelledby="diagnose-title" onClose={onClose}>
      <header>
        <h2 id="diagnose-title">Which part is to blame?</h2>
        <button type="button" className="game-button quiet-button" onClick={() => dialog.current?.close()}>
          Not yet
        </button>
      </header>
      <div className="part-choices">
        {partIds.map((part) => (
          <button
            key={part}
            type="button"
            className="game-button quiet-button"
            onClick={() => {
              act({ type: "diagnose", part });
              dialog.current?.close();
            }}
          >
            {parts[part].name}
          </button>
        ))}
      </div>
      <GiveUp
        act={(action) => {
          act(action);
          dialog.current?.close();
        }}
      />
    </dialog>
  );
}

function Result({ state, xp, isNew, again }: { state: JobState; xp: number; isNew: string[]; again: () => void }) {
  const { job } = state;
  const next = jobs[jobs.indexOf(job) + 1];
  const stars = starsFor(state);
  return (
    <Page title={state.outcome === "refused" ? "Right call. Job stopped." : "Fixed!"}>
      <div className="result">
        <Stars count={stars} />
        <p>
          {state.outcome === "refused"
            ? `You kept ${job.customer} safe. The laptop goes to a battery specialist, and you still get paid for the inspection.`
            : `${job.customer} gets a clean ${job.machine.model} back.`}
        </p>
        <p className="reward">
          ${job.pay} earned, +{xp} XP
        </p>
        {isNew.length > 0 && (
          <section aria-labelledby="learned">
            <h2 id="learned">New commands in your notebook</h2>
            <dl className="learned">
              {isNew.map((name) => (
                <div key={name}>
                  <dt>
                    <code>{commandInfo[name]!.usage}</code>
                  </dt>
                  <dd>{commandInfo[name]!.short}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        {state.gaveUp && <p>You asked for the answer, which cost one star. Play again to earn it back.</p>}
        {state.mistakes.length > 0 && (
          <section aria-labelledby="mistakes">
            <h2 id="mistakes">For next time</h2>
            <ul>
              {state.mistakes.map((mistake) => (
                <li key={mistake.id}>{mistake.text}</li>
              ))}
            </ul>
          </section>
        )}
        <div className="row">
          {next ? (
            <Link className="game-button big" to={`/job/${next.id}`}>
              Next job
            </Link>
          ) : (
            <Link className="game-button big" to="/">
              Back to the shop
            </Link>
          )}
          <button type="button" className="game-button quiet-button" onClick={again}>
            Play again
          </button>
          {next && (
            <Link className="game-button quiet-button" to="/">
              Shop
            </Link>
          )}
        </div>
      </div>
    </Page>
  );
}

function PlayJob({ job, again }: { job: Job; again: () => void }) {
  const [state, dispatch] = useReducer(reduce, job, startJob);
  const [place, setPlace] = useState<Place>("terminal");
  const [closeUp, setCloseUp] = useState<PartId | null>(null);
  const [diagnosing, setDiagnosing] = useState(false);
  const [readingClues, setReadingClues] = useState(false);
  const [quiet, setQuiet] = useState(isMuted);
  const { progress, gain } = useProgress();
  const [before] = useState(progress);

  const act = (action: Action) => {
    sounds.click();
    dispatch(action);
  };

  const lastMistakes = useRef(0);
  useEffect(() => {
    if (state.mistakes.length > lastMistakes.current) sounds.wrong();
    lastMistakes.current = state.mistakes.length;
  }, [state.mistakes.length]);

  useEffect(() => {
    if (state.learned.length) gain({ commands: state.learned });
  }, [state.learned, gain]);
  useEffect(() => {
    if (state.seen.length) gain({ parts: state.seen });
  }, [state.seen, gain]);
  useEffect(() => {
    if (!state.outcome) return;
    sounds.win();
    window.scrollTo(0, 0);
    gain({ stars: { [job.id]: starsFor(state) } });
  }, [state.outcome]);

  if (state.outcome) {
    return (
      <Result
        state={state}
        xp={xpOf(progress) - xpOf(before)}
        isNew={state.learned.filter((name) => !before.commands.includes(name))}
        again={again}
      />
    );
  }

  const canDiagnose = !state.diagnosed && missingChecks(state).length === 0;
  return (
    <Page title={job.title}>
      <div className="job" data-place={place} data-started={state.ran.length > 0}>
        <div className="job-top">
          <p className="says">
            {job.customer}: “{job.says}”
          </p>
          <Stars count={starsFor(state)} />
          {!state.diagnosed && (
            <button
              type="button"
              className="game-button quiet-button"
              onClick={() => {
                if (state.clues === 0) act({ type: "clue" });
                setReadingClues(true);
              }}
            >
              {state.clues === 0 ? "Get a clue" : `Clues ${state.clues}/${job.clues.length}`}
            </button>
          )}
          <button
            type="button"
            className="text-button sound"
            onClick={() => {
              setMuted(!quiet);
              setQuiet(!quiet);
            }}
          >
            {quiet ? "Turn sound on" : "Turn sound off"}
          </button>
        </div>
        <Coach state={state} place={place} go={setPlace} />
        {state.note && (
          <p className="note" data-tone={state.note.tone} role="alert">
            {state.note.text}
          </p>
        )}
        {(canDiagnose || readyToHandBack(state)) && (
          <div className="row">
            {canDiagnose && (
              <button type="button" className="game-button big" onClick={() => setDiagnosing(true)}>
                Name the faulty part
              </button>
            )}
            {readyToHandBack(state) && (
              <button type="button" className="game-button big" onClick={() => act({ type: "hand-back" })}>
                Hand it back
              </button>
            )}
          </div>
        )}
        <div className="place-switch narrow-only" role="group" aria-label="Where to work">
          {(["terminal", "bench"] as const).map((id) => (
            <button key={id} type="button" aria-pressed={place === id} onClick={() => setPlace(id)}>
              {id === "terminal" ? "Terminal" : "Workbench"}
            </button>
          ))}
        </div>
        <div className="places">
          <Terminal state={state} onRun={(line) => act({ type: "command", line })} onBoot={() => act({ type: "boot" })} />
          <Bench
            state={state}
            act={act}
            onOpen={(part) => {
              act({ type: "see", part });
              setCloseUp(part);
            }}
          />
        </div>
      </div>
      {closeUp && (
        <CloseUp
          state={state}
          part={closeUp}
          onMistake={(mistake) => dispatch({ type: "mistake", mistake })}
          onCleaned={() => dispatch({ type: "cleaned", part: closeUp })}
          onClose={() => setCloseUp(null)}
        />
      )}
      {readingClues && <Clues state={state} act={act} onClose={() => setReadingClues(false)} />}
      {diagnosing && <Diagnose act={act} onClose={() => setDiagnosing(false)} />}
    </Page>
  );
}

export function JobScreen() {
  const { id } = useParams();
  const { progress } = useProgress();
  const [round, setRound] = useState(0);
  const index = jobs.findIndex((job) => job.id === id);
  const job = jobs[index];
  if (!job) return <NotFound />;
  if (!isUnlocked(progress, index)) return <Navigate to="/" replace />;
  return <PlayJob key={`${job.id}-${round}`} job={job} again={() => setRound(round + 1)} />;
}

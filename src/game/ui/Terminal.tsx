import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { JobState } from "../engine";
import { closedUp } from "../engine";

export function Terminal({ state, onRun, onBoot }: { state: JobState; onRun: (line: string) => void; onBoot: () => void }) {
  const [line, setLine] = useState("");
  const [back, setBack] = useState(0);
  const history = useRef<string[]>([]);
  const output = useRef<HTMLDivElement>(null);
  const { machine } = state.job;
  const prompt = `${machine.user}@${machine.host}:~$`;

  useEffect(() => {
    if (output.current) output.current.scrollTop = output.current.scrollHeight;
  }, [state.lines, state.on]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!line.trim()) return;
    history.current.push(line);
    setBack(0);
    setLine("");
    onRun(line);
  };
  const recall = (event: KeyboardEvent) => {
    const step = event.key === "ArrowUp" ? 1 : event.key === "ArrowDown" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = Math.min(history.current.length, Math.max(0, back + step));
    setBack(next);
    setLine(next ? history.current[history.current.length - next]! : "");
  };

  if (!state.on) {
    return (
      <section className="terminal off" aria-label="Terminal">
        <p>The laptop is off.</p>
        <button type="button" className="game-button" onClick={onBoot}>
          Turn it on
        </button>
        {!closedUp(state) && <p>Close it up first.</p>}
      </section>
    );
  }
  return (
    <section className="terminal" aria-label="Terminal">
      <div className="terminal-output" ref={output} tabIndex={0} role="log" aria-label="Terminal output">
        {state.lines.map((entry, i) => (
          <p key={i} data-kind={entry.kind}>
            {entry.kind === "input" && <span className="prompt">{prompt} </span>}
            {entry.text || "\u00a0"}
          </p>
        ))}
      </div>
      <form onSubmit={submit}>
        <label htmlFor="command" className="prompt">
          $<span className="visually-hidden"> Type a command</span>
        </label>
        <input
          id="command"
          value={line}
          placeholder="Type a command"
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="go"
          onChange={(event) => setLine(event.target.value)}
          onKeyDown={recall}
        />
        <button type="submit" className="game-button">
          Run
        </button>
      </form>
    </section>
  );
}

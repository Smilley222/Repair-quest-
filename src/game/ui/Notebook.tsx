import { Link } from "react-router";
import { Page } from "../../ui/Page";
import { commandInfo } from "../commands";
import { closeBox, PartArt } from "./art";
import { partIds, parts } from "../parts";
import { useProgress } from "./ProgressContext";

export function Notebook() {
  const { progress } = useProgress();
  const all = Object.entries(commandInfo);
  return (
    <Page title="Notebook">
      <section aria-labelledby="commands">
        <h2 id="commands">
          Commands, {progress.commands.length} of {all.length} learned
        </h2>
        <p>These are real Linux commands. Run one in a job to add it here.</p>
        <dl className="learned">
          {all
            .filter(([name]) => progress.commands.includes(name))
            .map(([name, info]) => (
              <div key={name}>
                <dt>
                  <code>{info.usage}</code>
                </dt>
                <dd>
                  {info.short}. {info.look}
                </dd>
              </div>
            ))}
        </dl>
      </section>
      <section aria-labelledby="parts">
        <h2 id="parts">
          Parts, {progress.parts.length} of {partIds.length} inspected
        </h2>
        <p>Tap a part on the workbench to inspect it.</p>
        <ul className="part-list">
          {partIds
            .filter((id) => progress.parts.includes(id))
            .map((id) => {
              const box = closeBox[id];
              return (
                <li key={id}>
                  <svg viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} aria-hidden="true">
                    <PartArt part={id} close />
                  </svg>
                  <h3>{parts[id].name}</h3>
                  <p>{parts[id].what}</p>
                  <p>{parts[id].dirt}</p>
                  <p>
                    <strong>{parts[id].dont}</strong>
                  </p>
                </li>
              );
            })}
        </ul>
      </section>
      <p>
        <Link to="/safety">Read all the safety rules</Link>
      </p>
    </Page>
  );
}

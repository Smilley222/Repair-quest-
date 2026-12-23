import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { content, findBlueprint, findSource } from "../content";
import { specRows } from "../laptop-facts";
import type { OwnedLaptop } from "../schema";
import { removeLaptop, useLaptop } from "../storage/laptops";
import { FactView } from "../ui/FactView";
import { LoadingPage, Page, StorageFailedPage } from "../ui/Page";
import { WarningSection } from "../ui/WarningCard";
import { NotFound } from "./NotFound";

const criticalRules = content.safetyRules.filter((rule) => rule.severity === "critical");

function SerialNumber({ value }: { value: string }) {
  const [shown, setShown] = useState(false);
  if (!value) return <>Not recorded</>;
  return (
    <>
      <span className="tag">{shown ? value : "Hidden"}</span>{" "}
      <button type="button" className="button plain" onClick={() => setShown(!shown)}>
        {shown ? "Hide" : "Show"} serial number
      </button>
    </>
  );
}

function RemoveLaptop({ laptop }: { laptop: OwnedLaptop }) {
  const navigate = useNavigate();
  const [step, setStep] = useState<"idle" | "confirming" | "failed">("idle");

  const remove = async () => {
    try {
      await removeLaptop(laptop.id);
      navigate("/laptops");
    } catch {
      setStep("failed");
    }
  };

  return (
    <section aria-labelledby="remove">
      <h2 id="remove">Remove this laptop</h2>
      {step === "idle" ? (
        <button type="button" className="button plain" onClick={() => setStep("confirming")}>
          Remove {laptop.nickname}
        </button>
      ) : (
        <div className="stack">
          <p role="alert">
            {step === "failed"
              ? `${laptop.nickname} could not be removed. Try again.`
              : `Remove ${laptop.nickname} and everything recorded for it? This cannot be undone.`}
          </p>
          <div className="row">
            <button type="button" className="button danger" onClick={remove}>
              Remove permanently
            </button>
            <button type="button" className="button plain" onClick={() => setStep("idle")}>
              Keep laptop
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

export function LaptopDetail() {
  const { id = "" } = useParams();
  const result = useLaptop(id);
  if (result.state === "loading") return <LoadingPage />;
  if (result.state === "failed") return <StorageFailedPage />;
  if (!result.data) return <NotFound />;

  const laptop = result.data;
  const blueprint = findBlueprint(laptop.blueprintId);

  return (
    <Page
      title={laptop.nickname}
      actions={
        <Link className="button" to={`/laptops/${laptop.id}/edit`}>
          Edit details
        </Link>
      }
    >
      <p className="lead">
        {laptop.manufacturer} {laptop.model}
      </p>

      <section aria-labelledby="identity">
        <h2 id="identity">Identity</h2>
        <dl className="spec-list">
          <div>
            <dt>Product number</dt>
            <dd>{laptop.productNumber ? <span className="tag">{laptop.productNumber}</span> : "Not recorded"}</dd>
          </div>
          <div>
            <dt>Serial number</dt>
            <dd>
              <SerialNumber value={laptop.serialNumber} />
            </dd>
          </div>
          {blueprint && (
            <>
              <div>
                <dt>Documented model</dt>
                <dd>
                  <FactView fact={blueprint.model} />
                </dd>
              </div>
              <div>
                <dt>Machine types covered</dt>
                <dd>
                  <FactView fact={blueprint.machineTypes} />
                </dd>
              </div>
              <div>
                <dt>Generation</dt>
                <dd>
                  <FactView fact={blueprint.generation} />
                </dd>
              </div>
            </>
          )}
        </dl>
      </section>

      <WarningSection warnings={criticalRules} />
      <p>
        <Link to="/safety">Read every safety rule</Link>
      </p>

      <section aria-labelledby="specs">
        <h2 id="specs">Specifications</h2>
        <dl className="spec-list">
          {specRows(laptop, blueprint).map((row) => (
            <div key={row.key}>
              <dt>{row.label}</dt>
              <dd className="stack">
                {row.facts.map((fact) => (
                  <FactView key={fact.status} fact={fact} />
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {blueprint ? (
        <>
          <section aria-labelledby="cleaning">
            <h2 id="cleaning">{laptop.manufacturer}'s cleaning advice</h2>
            <ul className="fact-list">
              {blueprint.cleaningRequirements.map((fact, index) => (
                <li key={index}>
                  <FactView fact={fact} />
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="service">
            <h2 id="service">Opening this laptop</h2>
            <ul className="fact-list">
              {blueprint.serviceability.map((fact, index) => (
                <li key={index}>
                  <FactView fact={fact} />
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : (
        <section aria-labelledby="undocumented">
          <h2 id="undocumented">No documentation yet</h2>
          <p>
            This model has no checked documentation in Repair Quest. Do not open it by following instructions for a
            different laptop.
          </p>
        </section>
      )}

      {blueprint && (
        <section aria-labelledby="documents">
          <h2 id="documents">Documents</h2>
          <ul className="fact-list">
            {blueprint.documentation.map(findSource).map(
              (source) =>
                source && (
                  <li key={source.id}>
                    <a href={source.url} target="_blank" rel="noreferrer">
                      {source.title}
                    </a>
                    <p className="quiet">
                      {[source.publisher, source.edition, `checked ${source.checkedOn}`].filter(Boolean).join(" · ")}
                    </p>
                    {source.note && <p className="quiet">{source.note}</p>}
                  </li>
                ),
            )}
          </ul>
        </section>
      )}

      <RemoveLaptop laptop={laptop} />
    </Page>
  );
}

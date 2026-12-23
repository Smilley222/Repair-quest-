import type { ComponentType } from "react";
import type { Severity, Warning } from "../schema";
import { InfoIcon, StopIcon, TriangleIcon } from "./icons";

export const severityInfo: Record<Severity, { label: string; meaning: string; Icon: ComponentType }> = {
  critical: { label: "Critical", meaning: "Stop. Risk of injury, fire or serious damage.", Icon: StopIcon },
  warning: { label: "Warning", meaning: "High risk of damaging a component.", Icon: TriangleIcon },
  caution: { label: "Caution", meaning: "Possible minor damage or a wrong step.", Icon: InfoIcon },
};

export function SeverityLabel({ severity }: { severity: Severity }) {
  const { label, Icon } = severityInfo[severity];
  return (
    <span className="severity" data-severity={severity}>
      <Icon />
      {label}
    </span>
  );
}

export function WarningCard({ warning, headingLevel }: { warning: Warning; headingLevel: 3 | 4 }) {
  const Heading = `h${headingLevel}` as const;
  return (
    <article className="warning" data-severity={warning.severity}>
      <SeverityLabel severity={warning.severity} />
      <Heading>{warning.action}</Heading>
      <dl>
        <dt>Why</dt>
        <dd>{warning.why}</dd>
        <dt>Possible damage</dt>
        <dd>{warning.damage}</dd>
        <dt>Do this instead</dt>
        <dd className="safer">{warning.saferAlternative}</dd>
      </dl>
    </article>
  );
}

/** The heading is fixed by the project's safety requirements, so it lives in one place. */
export function WarningSection({ warnings }: { warnings: Warning[] }) {
  return (
    <section aria-labelledby="what-not-to-do">
      <h2 id="what-not-to-do">
        <span aria-hidden="true">⚠️ </span>WHAT NOT TO DO
      </h2>
      <div className="warning-list">
        {warnings.map((warning) => (
          <WarningCard key={warning.id} warning={warning} headingLevel={3} />
        ))}
      </div>
    </section>
  );
}

import type { ComponentType } from "react";
import { findSource } from "../content";
import type { FactStatus, ListFact, TextFact } from "../schema";
import { BookIcon, CheckIcon, EmptyIcon, PersonIcon, QuestionIcon } from "./icons";

export const factStatusInfo: Record<FactStatus, { label: string; meaning: string; Icon: ComponentType }> = {
  verified: { label: "Verified", meaning: "Documented and checked on the actual laptop.", Icon: CheckIcon },
  manufacturer: { label: "Manufacturer", meaning: "Stated in official documentation.", Icon: BookIcon },
  user: { label: "Entered by you", meaning: "Reported by the owner and not checked.", Icon: PersonIcon },
  assumption: { label: "Unconfirmed", meaning: "Likely, but not proven yet.", Icon: QuestionIcon },
  needed: { label: "Information needed", meaning: "Unknown. Nothing has been guessed.", Icon: EmptyIcon },
};

export function FactBadge({ status }: { status: FactStatus }) {
  const { label, Icon } = factStatusInfo[status];
  return (
    <span className="badge" data-status={status}>
      <Icon />
      {label}
    </span>
  );
}

export function SourceLinks({ ids }: { ids: string[] }) {
  const sources = ids.map(findSource).filter((source) => source !== undefined);
  if (sources.length === 0) return null;
  return (
    <p className="quiet">
      Source:{" "}
      {sources.map((source, index) => (
        <span key={source.id}>
          {index > 0 && ", "}
          <a href={source.url} target="_blank" rel="noreferrer">
            {source.title}
          </a>
        </span>
      ))}
    </p>
  );
}

export function FactView({ fact }: { fact: TextFact | ListFact }) {
  const value = Array.isArray(fact.value) ? fact.value.join(", ") : fact.value;
  return (
    <div className="fact">
      {value && <p>{value}</p>}
      <FactBadge status={fact.status} />
      {fact.note && <p className="quiet">{fact.note}</p>}
      <SourceLinks ids={fact.sourceIds} />
    </div>
  );
}

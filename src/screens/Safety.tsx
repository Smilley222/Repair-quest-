import { content } from "../content";
import { factStatuses, severities } from "../schema";
import { FactBadge, factStatusInfo } from "../ui/FactView";
import { Page } from "../ui/Page";
import { SeverityLabel, WarningSection, severityInfo } from "../ui/WarningCard";

const rules = [...content.safetyRules].sort((a, b) => severities.indexOf(a.severity) - severities.indexOf(b.severity));

export function Safety() {
  return (
    <Page title="Safety rules">
      <p className="lead">
        This is general guidance for every laptop. Your exact model's manual comes first for opening the case and
        disconnecting the battery.
      </p>
      <dl className="key">
        {severities.map((severity) => (
          <div key={severity}>
            <dt>
              <SeverityLabel severity={severity} />
            </dt>
            <dd>{severityInfo[severity].meaning}</dd>
          </div>
        ))}
      </dl>
      <WarningSection warnings={rules} />
      <section aria-labelledby="evidence">
        <h2 id="evidence">How facts are labelled</h2>
        <dl className="key">
          {factStatuses.map((status) => (
            <div key={status}>
              <dt>
                <FactBadge status={status} />
              </dt>
              <dd>{factStatusInfo[status].meaning}</dd>
            </div>
          ))}
        </dl>
      </section>
    </Page>
  );
}

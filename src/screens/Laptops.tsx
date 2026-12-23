import { Link } from "react-router";
import { findBlueprint } from "../content";
import { countKnown } from "../laptop-facts";
import { specKeys, type OwnedLaptop } from "../schema";
import { useLaptops } from "../storage/laptops";
import { LoadingPage, Page, StorageFailedPage } from "../ui/Page";

function LaptopCard({ laptop }: { laptop: OwnedLaptop }) {
  const known = countKnown(laptop, findBlueprint(laptop.blueprintId));
  return (
    <li className="card">
      <h2>
        <Link to={`/laptops/${laptop.id}`}>{laptop.nickname}</Link>
      </h2>
      <p>
        {laptop.manufacturer} {laptop.model}
      </p>
      {laptop.productNumber && <p className="tag">{laptop.productNumber}</p>}
      <div className="meter">
        <span className="quiet">
          {known} of {specKeys.length} specifications known
        </span>
        <span className="meter-track" aria-hidden="true">
          <span style={{ width: `${(known / specKeys.length) * 100}%` }} />
        </span>
      </div>
    </li>
  );
}

export function Laptops() {
  const laptops = useLaptops();
  if (laptops.state === "loading") return <LoadingPage />;
  if (laptops.state === "failed") return <StorageFailedPage />;

  return (
    <Page
      title="Your laptops"
      actions={
        <Link className="button" to="/laptops/new">
          Add a laptop
        </Link>
      }
    >
      {laptops.data.length === 0 ? (
        <p>No laptops yet. Add one to start its record.</p>
      ) : (
        <ul className="card-grid">
          {laptops.data.map((laptop) => (
            <LaptopCard key={laptop.id} laptop={laptop} />
          ))}
        </ul>
      )}
      <p className="quiet">Your laptops are saved only in this browser. Clearing its data removes them.</p>
    </Page>
  );
}

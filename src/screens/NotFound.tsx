import { Link } from "react-router";
import { Page } from "../ui/Page";

export const NotFound = () => (
  <Page title="Page not found">
    <p>This page or laptop does not exist. It may have been removed.</p>
    <p>
      <Link to="/">Go to your laptops</Link>
    </p>
  </Page>
);

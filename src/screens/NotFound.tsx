import { Link } from "react-router";
import { Page } from "../ui/Page";

export const NotFound = () => (
  <Page title="Page not found">
    <p>This page does not exist. It may have been removed.</p>
    <p>
      <Link to="/">Go to the shop</Link>
    </p>
  </Page>
);

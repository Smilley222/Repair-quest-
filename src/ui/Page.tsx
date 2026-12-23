import { useEffect, useRef, type ReactNode } from "react";
import { useLocation } from "react-router";

let previousPath: string | undefined;

/** Sets the document title and moves focus to the heading after navigation. */
export function Page({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const { pathname } = useLocation();

  useEffect(() => {
    document.title = `${title} · Repair Quest`;
  }, [title]);

  useEffect(() => {
    // The first page load keeps the browser's normal focus.
    if (previousPath !== undefined && previousPath !== pathname) {
      heading.current?.focus();
      window.scrollTo(0, 0);
    }
    previousPath = pathname;
  }, [pathname]);

  return (
    <>
      <div className="page-head">
        <h1 ref={heading} tabIndex={-1}>
          {title}
        </h1>
        {actions}
      </div>
      {children}
    </>
  );
}

export const LoadingPage = () => (
  <Page title="Loading">
    <p role="status">Opening your saved laptops…</p>
  </Page>
);

export const StorageFailedPage = () => (
  <Page title="Saved laptops could not be opened">
    <p role="alert">
      This browser is blocking storage, or it is out of space. Leave private browsing or free some space, then reload.
    </p>
  </Page>
);

import { type ReactNode, useEffect } from "react";
import { Link, type Route } from "../app/router";

interface PageHeaderProps {
  title: string;
  /** The page above this one. */
  parent?: { label: string; to: Route };
  /** Actions, or a state. */
  children?: ReactNode;
}

export function PageHeader({ title, parent, children }: PageHeaderProps) {
  useEffect(() => {
    document.title = `${title} · Soaig`;
  }, [title]);

  return (
    <header className="page-header">
      <div>
        {parent && (
          <Link to={parent.to} className="parent">
            {parent.label}
          </Link>
        )}
        <h1>{title}</h1>
      </div>
      <div className="actions">{children}</div>
    </header>
  );
}

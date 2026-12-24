import { type ReactNode, useEffect } from "react";
import { Link, type Route } from "../app/router";
import { Icon } from "./Icon";
import { PageActionsPlace } from "./PageActions";

interface PageHeaderProps {
  title: string;
  /** The page above this one. */
  parent?: { label: string; to: Route };
  logo?: ReactNode;
  /** Actions, or a state. */
  children?: ReactNode;
}

export function PageHeader({ title, parent, logo, children }: PageHeaderProps) {
  useEffect(() => {
    document.title = `${title} · Soaig`;
  }, [title]);

  return (
    <header className="page-header">
      <div>
        {parent && (
          <Link to={parent.to} className="parent">
            <Icon name="back" />
            {parent.label}
          </Link>
        )}
        <h1 tabIndex={-1}>
          {logo}
          {title}
        </h1>
      </div>
      <div className="actions">
        <PageActionsPlace />
        {children}
      </div>
    </header>
  );
}

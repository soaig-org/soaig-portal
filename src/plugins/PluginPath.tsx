import { type ReactNode, useId, useState } from "react";
import { useApi } from "../api/session";
import type { Scope, StoredObject } from "../api/types";
import { useResource } from "../api/useResource";
import { Link } from "../app/router";
import { useI18n } from "../i18n";
import { useDisabledServices } from "../objects/useDisabledServices";
import { ErrorNotice } from "../ui/Feedback";
import { Icon, type IconName } from "../ui/Icon";
import { PluginLogo } from "../ui/PluginLogo";
import { layOut, type PathLayout, type Point, type Stop } from "./pathLayout";
import { pathOf, SCOPE_TITLES } from "./requestPath";

const rem = (size: number) => `${size / 16}rem`;
const at = ({ x, y }: Point) => ({ left: rem(x), top: rem(y) });

/** The way of a request through the plugins of a workspace, for a route and a consumer to choose. */
export function PluginPath({ workspace, plugins }: { workspace: string; plugins: StoredObject[] }) {
  const { t } = useI18n();
  const api = useApi();
  const { data, error } = useResource(workspace, async () => {
    const [routes, provided, manifests] = await Promise.all([
      api.list(workspace, "routes"),
      api.provided(workspace),
      api.pluginManifests(),
    ]);
    return { routes: [...routes, ...provided.routes], guards: provided.plugins, manifests };
  });
  const disabledServices = useDisabledServices(workspace, "routes");
  const [routeName, setRouteName] = useState<string>();
  const [consumer, setConsumer] = useState("");

  if (error) return <ErrorNotice error={error} />;
  const { routes = [], guards = [], manifests = [] } = data ?? {};
  const route =
    routes.find(({ name }) => name === routeName) ??
    routes.find(({ name }) => plugins.some((plugin) => plugin.route === name)) ??
    routes[0];
  if (!route) return null;

  // The others all follow the same path: there may be thousands of them.
  const consumers = [...new Set(plugins.flatMap((plugin) => (plugin.consumer as string) || []))].sort();
  const service = route.service as string;
  const isOff = route.enabled === false || disabledServices.includes(service);
  return (
    <section className="request-path">
      <header>
        <h2>{t("Path of a request")}</h2>
        <Choice label={t("Route")} value={route.name} onChange={setRouteName}>
          {routes.map(({ name }) => (
            <option key={name}>{name}</option>
          ))}
        </Choice>
        {consumers.length > 0 && (
          <Choice label={t("Consumer")} value={consumer} onChange={setConsumer}>
            <option value="">{t("Any other")}</option>
            {consumers.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </Choice>
        )}
      </header>
      {isOff && <p>{t("This route or its service is off: its requests get a 503 answer.")}</p>}
      <Drawing
        layout={layOut(pathOf([...plugins, ...guards], manifests, route, consumer))}
        names={{ service, route: route.name, consumer }}
      />
    </section>
  );
}

interface ChoiceProps {
  label: string;
  value: string;
  onChange(value: string): void;
  children: ReactNode;
}

function Choice({ label, value, onChange, children }: ChoiceProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        {children}
      </select>
    </div>
  );
}

interface DrawingProps {
  layout: PathLayout;
  /** The object that each lane stands for. */
  names: Partial<Record<Scope, string>>;
}

function Drawing({ layout, names }: DrawingProps) {
  const { t } = useI18n();
  const { width, height, lanes, start, service, finish, request, response, end } = layout;
  return (
    <div className="path-scroll">
      <ul className="path-lanes">
        {lanes.map(({ scope, height, isEmpty }) => (
          <li key={scope ?? "called"} style={{ height: rem(height) }}>
            {scope ? t(SCOPE_TITLES[scope]) : t("Called service")}
            {scope && <small>{isEmpty ? t("No plugin") : names[scope]}</small>}
          </li>
        ))}
      </ul>
      <div className="path-map" style={{ width: rem(width), height: rem(height) }}>
        <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
          {lanes.slice(1).map(({ y }) => (
            <path key={y} className="border" d={`M0 ${y + 0.5}H${width}`} />
          ))}
          <path d={layout.line} />
          <path className="end" d={layout.endLine} />
        </svg>
        <h3 style={{ left: rem(start.x) }}>{t("Request")}</h3>
        <End icon="consumers" place={start}>
          {t("Client")}
        </End>
        <Stops stops={request} />
        <End icon="services" place={service}>
          {names.service}
        </End>
        <h3 style={{ left: rem(service.x) }}>{t("Response")}</h3>
        <Stops stops={response} />
        <End icon="consumers" place={finish}>
          {t("Client")}
        </End>
        {end.length > 0 && <h3 style={{ left: rem(finish.x) }}>{t("After the response")}</h3>}
        <Stops stops={end} />
      </div>
    </div>
  );
}

function End({ icon, place, children }: { icon: IconName; place: Point; children: ReactNode }) {
  return (
    <p className="path-stop path-end" style={at(place)}>
      <Icon name={icon} />
      <span>{children}</span>
    </p>
  );
}

function Stops({ stops }: { stops: Stop[] }) {
  const { t } = useI18n();
  return (
    <ol>
      {stops.map(({ plugin: { id, name, workspace, plugin, provided_by }, replacedBy, ...place }) => {
        const title = replacedBy
          ? t("{name}, replaced by {other}, which is more specific", { name, other: replacedBy.name })
          : name;
        return (
          <li key={id} className="path-stop" data-replaced={Boolean(replacedBy)} style={at(place)}>
            <Link
              to={{ page: "edit", workspace, kind: "plugins", name: String(provided_by ?? name) }}
              title={title}
              aria-label={`${plugin}: ${title}`}
            >
              <PluginLogo plugin={plugin as string} />
              <span>{plugin as string}</span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

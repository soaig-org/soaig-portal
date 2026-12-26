import { type DragEvent, useState } from "react";
import type { ObjectDocument, PluginManifest, StoredObject } from "../api/types";
import { Link, type Route } from "../app/router";
import { type I18n, useI18n } from "../i18n";
import { ObjectSwitch } from "../objects/ObjectSwitch";
import { useObjectChange } from "../objects/useObjectChange";
import { Icon } from "../ui/Icon";
import { PluginLogo } from "../ui/PluginLogo";
import { isProtection } from "./byCategory";
import { isMovable, type Move, moveBeyond, moveByOne, type Place, type Row } from "./pluginOrder";

interface OrderTableProps {
  place: Place;
  rows: Row[];
  manifests: PluginManifest[];
  editable: boolean;
  /** The address of a plugin that is set here. */
  to(plugin: string): Route;
  reload(): void;
  onDelete(name: string): void;
}

/** The plugins in the order that they run. Those that are set here can move, with the mouse or the keyboard. */
export function OrderTable({ place, rows, manifests, editable, to, reload, onDelete }: OrderTableProps) {
  const i18n = useI18n();
  const { t } = i18n;
  const change = useObjectChange("plugins", reload);
  const [dragged, setDragged] = useState<Row>();
  const [busy, setBusy] = useState(false);

  const apply = async (row: Row, move?: Move) => {
    if (!move || busy) return;
    setBusy(true);
    const { name } = row.binding;
    await change(
      row.binding,
      { ...move },
      t("{name} moved. The gateways apply it within seconds.", { name }),
    );
    setBusy(false);
  };

  const dropOn = (target: Row) => ({
    onDragOver: (event: DragEvent) => {
      if (dragged && moveBeyond(dragged, target, rows, manifests)) event.preventDefault();
    },
    onDrop: (event: DragEvent) => {
      event.preventDefault();
      if (dragged) apply(dragged, moveBeyond(dragged, target, rows, manifests));
    },
  });

  return (
    <div className="table-scroll">
      <table className="plugin-order">
        <thead>
          <tr>
            <th>{t("Plugin")}</th>
            <th>{t("Set on")}</th>
            <th>{t("Order")}</th>
            <th>{t("State")}</th>
            {editable && <td />}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const { binding, isOwn, replacedBy } = row;
            const { id, name, plugin } = binding;
            const canMove = editable && isMovable(row);
            return (
              <tr
                key={id}
                data-replaced={Boolean(replacedBy)}
                draggable={canMove}
                onDragStart={(event) => {
                  // Firefox only starts with some data.
                  event.dataTransfer.setData("text/plain", name);
                  setDragged(row);
                }}
                onDragEnd={() => setDragged(undefined)}
                {...dropOn(row)}
              >
                <th scope="row">
                  <span className="plugin">
                    <PluginLogo plugin={String(plugin)} />
                    <span>
                      <Link to={isOwn ? to(name) : originOf(binding)}>{name}</Link>
                      <small>{String(plugin)}</small>
                    </span>
                  </span>
                </th>
                <td>
                  {binding.paths
                    ? t("On its own paths")
                    : isOwn
                      ? (nameOf(restOf(place, binding), i18n) ?? t("Here"))
                      : t("Inherited: {place}", { place: nameOf(binding, i18n) ?? t("Workspace") })}
                  {replacedBy && <small>{t("Replaced by {name}", { name: replacedBy.name })}</small>}
                </td>
                <td>
                  {canMove ? (
                    <Arrows
                      row={row}
                      up={moveByOne(row, -1, rows, manifests)}
                      down={moveByOne(row, 1, rows, manifests)}
                      onMove={(move) => apply(row, move)}
                    />
                  ) : (
                    <span className="priority">{row.position}</span>
                  )}
                </td>
                <td>
                  {isOwn ? (
                    <ObjectSwitch
                      kind="plugins"
                      object={binding}
                      isProtection={isProtection(manifests.find((manifest) => manifest.name === plugin))}
                      onChange={reload}
                    />
                  ) : (
                    t("On")
                  )}
                </td>
                {editable && (
                  <td className="row-actions">
                    {isOwn && (
                      <button
                        type="button"
                        className="button small"
                        aria-label={t("Delete {name}", { name })}
                        onClick={() => onDelete(name)}
                      >
                        {t("Delete")}
                      </button>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

interface ArrowsProps {
  row: Row;
  up?: Move;
  down?: Move;
  onMove(move: Move): void;
}

function Arrows({ row: { binding, position }, up, down, onMove }: ArrowsProps) {
  const { t } = useI18n();
  const { name } = binding;
  return (
    <span className="arrows">
      <button
        type="button"
        className="icon-button"
        aria-label={t("Move {name} up", { name })}
        aria-disabled={!up}
        onClick={() => up && onMove(up)}
      >
        <Icon name="up" />
      </button>
      <button
        type="button"
        className="icon-button"
        aria-label={t("Move {name} down", { name })}
        aria-disabled={!down}
        onClick={() => down && onMove(down)}
      >
        <Icon name="down" />
      </button>
      <span className="priority">{position}</span>
      {binding.priority !== undefined && (
        <button
          type="button"
          className="button small"
          aria-label={t("Put {name} back in its usual place", { name })}
          onClick={() => onMove({ priority: undefined })}
        >
          {t("Usual place")}
        </button>
      )}
    </span>
  );
}

/** What limits settings beyond the place where they are shown, such as a consumer on the page of a route. */
const restOf = (place: Place, { service, route, consumer }: ObjectDocument): ObjectDocument =>
  place.consumer ? { service, route } : { consumer };

function nameOf({ service, route, consumer }: ObjectDocument, { t }: I18n): string | undefined {
  if (consumer) return `${t("Consumer")} ${consumer}`;
  if (route) return `${t("Route")} ${route}`;
  return service ? `${t("Service")} ${service}` : undefined;
}

/** Where settings that are inherited can be changed. */
function originOf({ workspace, name, service, paths }: StoredObject): Route {
  if (paths) return { page: "edit", workspace, kind: "plugins", name };
  const tab = { tab: "plugins", plugin: name };
  return service
    ? { page: "edit", workspace, kind: "services", name: String(service), ...tab }
    : { page: "workspace", workspace, plugin: name };
}

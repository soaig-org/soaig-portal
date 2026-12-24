import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, it, vi } from "vitest";
import type { FilterOutcome } from "../api/types";
import { I18nProvider } from "../i18n";
import { SchemaField } from "./SchemaField";

const api = vi.hoisted(() => ({ tryFilter: vi.fn() }));
vi.mock("../api/session", () => ({ useApi: () => api }));

/** Shows the field of a filter, for an Admin API that gives this outcome. */
function show(outcome: FilterOutcome | Error) {
  api.tryFilter.mockReset();
  if (outcome instanceof Error) api.tryFilter.mockRejectedValue(outcome);
  else api.tryFilter.mockResolvedValue(outcome);
  const Form = () => {
    const [value, setValue] = useState<unknown>();
    return (
      <SchemaField
        schema={{ type: "string", format: "jq" }}
        value={value}
        onChange={setValue}
        path="filter"
        label="Filter"
        required
      />
    );
  };
  render(<Form />, { wrapper: I18nProvider });
  return userEvent.setup();
}

const state = () => screen.getByRole("status").textContent;

it("runs a filter on an example, once the typing stops", async () => {
  const user = show({ output: "42" });
  expect(state()).toBe("");
  await user.type(screen.getByLabelText("Filter"), ".id");
  expect(state()).toBe("Checking…");
  await user.type(screen.getByLabelText(/Example/), "42");
  await screen.findByText("The filter works.");
  expect(screen.getByLabelText<HTMLTextAreaElement>("Result").value).toBe("42");
  expect(api.tryFilter).toHaveBeenLastCalledWith(".id", "42");
});

it("only checks a filter without example", async () => {
  const user = show({});
  await user.type(screen.getByLabelText("Filter"), ".");
  await screen.findByText("The filter is valid.");
  expect(api.tryFilter).toHaveBeenCalledExactlyOnceWith(".", undefined);
  await user.clear(screen.getByLabelText("Filter"));
  expect(state()).toBe("");
});

it.each<[FilterOutcome | Error, string]>([
  [
    { error: { source: "filter", message: "expected term, found the end", line: 2, column: 5 } },
    "Line 2, column 5: The filter is not complete.",
  ],
  [
    { error: { source: "input", message: "EOF while parsing a value at line 1 column 2" } },
    "The example is not valid JSON: line 1, column 2",
  ],
  [{ error: { source: "result", message: "the filter gives no result" } }, "The filter gives no result."],
  [new Error("This control plane cannot run filters."), "This control plane cannot run filters."],
])("tells what is wrong", async (outcome, message) => {
  const user = show(outcome);
  await user.type(screen.getByLabelText("Filter"), ".");
  await screen.findByText(message);
  expect(screen.getByRole("status").className).toBe("problem");
});

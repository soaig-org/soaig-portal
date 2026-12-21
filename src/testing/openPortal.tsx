import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../app/App";
import { FakeAdminApi, TOKEN } from "./fakeAdminApi";

/** Shows the portal at a path, signed in, in front of an Admin API in memory. */
export function openPortal(path = "", api = new FakeAdminApi()) {
  sessionStorage.setItem("soaig.token", TOKEN);
  history.replaceState(null, "", `/portal/${path}`);
  render(<App />);
  return { api, user: userEvent.setup() };
}

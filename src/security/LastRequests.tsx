import { useState } from "react";
import type { FindingRequest } from "../api/types";
import { FirstItems } from "../ui/FirstItems";
import { RequestDialog } from "./RequestDialog";
import { RequestTable } from "./SecurityTables";

/** The page reads them again with each report: older ones are on the page of their route. */
const MOST = 100;

interface LastRequestsProps {
  /** The latest first. */
  requests: FindingRequest[];
  showsWorkspace: boolean;
}

/** The last suspicious requests, whatever their route. */
export function LastRequests({ requests, showsWorkspace }: LastRequestsProps) {
  const [shown, setShown] = useState<FindingRequest>();
  return (
    <>
      <FirstItems items={requests.slice(0, MOST)} count={10}>
        {(items) => (
          <RequestTable requests={items} everyRoute showsWorkspace={showsWorkspace} onShow={setShown} />
        )}
      </FirstItems>
      {shown && <RequestDialog request={shown} onClose={() => setShown(undefined)} />}
    </>
  );
}

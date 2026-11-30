// Mix (placeholder): minutes, regions and kind of an own session follow.
import { Empty } from "../ui/Empty.tsx";
import { Screen } from "../ui/Screen.tsx";

export function Mix() {
  return (
    <Screen back="/" title="Zusammenstellen">
      <Empty icon="filter" title="Eigene Einheit">
        Dauer, Bereiche und Art wählst du bald hier.
      </Empty>
    </Screen>
  );
}

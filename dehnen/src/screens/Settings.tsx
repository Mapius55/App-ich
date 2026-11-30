// Einstellungen (placeholder): rhythm, sides, material and data follow.
import { Empty } from "../ui/Empty.tsx";
import { Screen } from "../ui/Screen.tsx";

export function Settings() {
  return (
    <Screen back="/" title="Einstellungen">
      <Empty icon="settings" title="Einstellungen folgen">
        Rhythmus, Seiten und Material stellst du bald hier ein.
      </Empty>
    </Screen>
  );
}

// Verlauf (placeholder): streak, weeks and the balance of regions follow.
import { Empty } from "../ui/Empty.tsx";
import { Screen } from "../ui/Screen.tsx";

export function History() {
  return (
    <Screen title="Verlauf">
      <Empty icon="history" title="Noch nichts zu sehen">
        Nach deiner ersten Einheit erscheinen hier Wochen, Serie und Bereiche.
      </Empty>
    </Screen>
  );
}

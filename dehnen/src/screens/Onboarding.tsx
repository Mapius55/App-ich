// Onboarding (placeholder): one screen, one button. The real introduction follows.
import { setOnboarded } from "../store.ts";
import { Button } from "../ui/Button.tsx";
import { Empty } from "../ui/Empty.tsx";
import { Screen } from "../ui/Screen.tsx";

export function Onboarding() {
  return (
    <Screen>
      <Empty
        icon="today"
        title="Kehrwasser"
        action={
          <Button variant="primary" size="lg" onClick={() => setOnboarded()}>
            Los
          </Button>
        }
      >
        Dehnen und Mobilisieren im gleichmässigen Rhythmus. Ohne Ton, deine Musik läuft weiter.
      </Empty>
    </Screen>
  );
}

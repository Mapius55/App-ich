// The player (placeholder): full screen, no tab bar. Countdown and animation follow.
import { formatMinutes } from "../format.ts";
import { back } from "../router.ts";
import { setSession, useStore } from "../store.ts";
import { Button } from "../ui/Button.tsx";
import { Empty } from "../ui/Empty.tsx";
import { Screen } from "../ui/Screen.tsx";

export function Player() {
  const session = useStore((s) => s.session);
  const close = () => {
    setSession(null);
    back("/");
  };
  return (
    <Screen>
      <Empty
        icon="timer"
        title={session ? session.title : "Keine Einheit bereit"}
        action={
          <Button variant="quiet" onClick={close}>
            Schliessen
          </Button>
        }
      >
        {session ? `${formatMinutes(session.seconds)}. Der Ablauf mit Countdown folgt.` : "Wähle unter Heute eine Einheit und starte sie dort."}
      </Empty>
    </Screen>
  );
}

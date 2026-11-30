// One routine (placeholder): its exercises and the start button follow.
import { routineById } from "../data/index.ts";
import { useRoute } from "../router.ts";
import { useStore } from "../store.ts";
import { Empty } from "../ui/Empty.tsx";
import { Screen } from "../ui/Screen.tsx";

export function RoutineDetail() {
  const { id } = useRoute();
  const custom = useStore((s) => s.routines);
  const routine = routineById(id, custom);
  return (
    <Screen back="/routinen" title={routine?.name ?? "Routine"}>
      <Empty icon="routines" title={routine ? "Ablauf folgt" : "Diese Routine gibt es nicht"}>
        {routine ? routine.subtitle || "Die Übungen dieser Routine erscheinen hier." : "Unter Routinen findest du alle Abläufe."}
      </Empty>
    </Screen>
  );
}

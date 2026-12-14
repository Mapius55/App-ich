import { useEffect, useState } from "react";
import { videoSource, type VideoSource } from "./store";
import type { Run } from "./types";

export type VideoState = { status: "loading" } | { status: "missing" } | { status: "ready"; url: string };

/** The film of a run as something a <video> can play. Follows the run when its film arrives. */
export function useVideo(run: Run | undefined): VideoState {
  const [state, setState] = useState<VideoState>({ status: "loading" });
  const id = run?.id;
  const hasVideo = run?.hasVideo;
  const path = run?.videoPath;
  useEffect(() => {
    if (!run) {
      setState({ status: "missing" });
      return;
    }
    let gone = false;
    let held: VideoSource | null = null;
    setState({ status: "loading" });
    void videoSource(run).then((src) => {
      if (gone) {
        src?.release();
        return;
      }
      held = src;
      setState(src ? { status: "ready", url: src.url } : { status: "missing" });
    });
    return () => {
      gone = true;
      held?.release();
    };
    // the run object changes with every edit; only these three decide which film to show
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, hasVideo, path]);
  return state;
}

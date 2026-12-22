import { Component, StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { boot } from "./lib/hot";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/glass.css";
import "./styles/parts.css";
import "./styles/screens.css";

/** If drawing fails, say so and offer a way back instead of an empty page. What was entered stays on the device. */
class Fallback extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="crash">
        <h1 className="t-title2">Das hat nicht geklappt</h1>
        <p className="t-body t-2">Linie konnte diese Ansicht nicht zeichnen. Deine Einträge sind noch da.</p>
        <button type="button" className="btn btn--prominent" onClick={() => location.reload()}>
          Neu laden
        </button>
      </main>
    );
  }
}

boot(() =>
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <Fallback>
        <App />
      </Fallback>
    </StrictMode>,
  ),
);

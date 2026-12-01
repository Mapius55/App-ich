// Screen: the frame of every screen. A header that stays (title, optional back button and actions),
// a scroll area that remembers its position per route, and room at the bottom for the tab bar and the safe area.
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { back as goBack, useScrollMemory } from "../router.ts";
import { IconButton } from "./Button.tsx";
import { cx } from "./cx.ts";

export interface ScreenProps {
  /** the title of the screen (the h1). Tab roots get the large display title, screens with a back button the compact one. */
  title?: ReactNode;
  /** a small uppercase line above the title (the date on Heute, the region of an exercise) */
  eyebrow?: ReactNode;
  /** true = back button; a path = back button that goes there when nothing lies behind this screen (opened by a deep link). Default fallback "/" */
  back?: boolean | string;
  /** own handler for the back button, instead of the router's back() */
  onBack?: () => void;
  /** trailing in the header, usually one or two IconButtons */
  actions?: ReactNode;
  /** own header content in place of eyebrow and title (a search field); back button and actions stay */
  header?: ReactNode;
  /** stays under the header and does not scroll (filter chips, a Segmented) */
  subheader?: ReactNode;
  /** stays at the bottom above the tab bar: the main action of the screen */
  footer?: ReactNode;
  /** no padding and no gap in the scroll area: the screen lays out its content edge to edge itself */
  flush?: boolean;
  /** key of the remembered scroll position (default: the path of the route) */
  scrollKey?: string;
  className?: string;
  children?: ReactNode;
}

export function Screen({ title, eyebrow, back, onBack, actions, header, subheader, footer, flush, scrollKey, className, children }: ScreenProps) {
  const scroll = useScrollMemory<HTMLDivElement>(scrollKey);
  const top = useRef<HTMLDivElement>(null);
  const hasBack = back !== undefined && back !== false;
  const hasHeader = hasBack || title !== undefined || eyebrow !== undefined || header !== undefined || actions !== undefined;

  // a hairline under the header as soon as content has scrolled beneath it
  useEffect(() => {
    const el = scroll.current;
    const head = top.current;
    if (!el || !head) return;
    const mark = () => {
      head.dataset.scrolled = el.scrollTop > 2 ? "true" : "false";
    };
    mark();
    el.addEventListener("scroll", mark, { passive: true });
    return () => el.removeEventListener("scroll", mark);
  }, [scroll]);

  return (
    <div className={cx("kw-screen", footer !== undefined && footer !== null && "kw-screen--footer", className)}>
      <div ref={top} className="kw-screen__top">
        {hasHeader && (
          <header className={cx("kw-screen__header", hasBack ? "kw-screen__header--sub" : "kw-screen__header--root")}>
            {hasBack && <IconButton className="kw-screen__back" icon="back" label="Zurück" onClick={() => (onBack ? onBack() : goBack(typeof back === "string" ? back : "/"))} />}
            {header !== undefined ? (
              <div className="kw-screen__heading">{header}</div>
            ) : (
              <div className="kw-screen__heading">
                {eyebrow !== undefined && eyebrow !== null && <p className="kw-screen__eyebrow kw-label">{eyebrow}</p>}
                {title !== undefined && title !== null && <h1 className="kw-screen__title kw-display">{title}</h1>}
              </div>
            )}
            {actions !== undefined && actions !== null && <div className="kw-screen__actions">{actions}</div>}
          </header>
        )}
        {subheader !== undefined && subheader !== null && <div className="kw-screen__sub">{subheader}</div>}
      </div>
      <div ref={scroll} className="kw-screen__scroll">
        <div className={cx("kw-screen__body", flush && "kw-screen__body--flush")}>{children}</div>
      </div>
      {footer !== undefined && footer !== null && <div className="kw-screen__footer">{footer}</div>}
    </div>
  );
}

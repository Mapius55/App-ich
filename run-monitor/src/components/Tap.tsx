// A button that fires the moment the finger lands, not when it lifts.
// A split time taken on release would be a tenth late.

import { useRef, type ButtonHTMLAttributes, type ReactNode } from "react";

interface Props extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> {
  onTap: () => void;
  children: ReactNode;
}

export function Tap({ onTap, children, disabled, ...rest }: Props) {
  const byPointer = useRef(false);
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled}
      onPointerDown={(e) => {
        if (disabled || (e.pointerType === "mouse" && e.button !== 0)) return;
        byPointer.current = true;
        onTap();
      }}
      onClick={() => {
        // a click without a pointer before it comes from the keyboard or a screen reader
        if (!byPointer.current) onTap();
        byPointer.current = false;
      }}
    >
      {children}
    </button>
  );
}

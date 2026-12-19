import { useEffect, useRef, useState } from 'react';
import { HelpCircle } from 'lucide-react';

/**
 * Compact, keyboard-accessible contextual tooltip (`?`).
 * Separates hover and click-pinned state so clicking a hovered icon pins it
 * instead of immediately closing it; closes on Escape or outside click.
 */
export default function InfoTip({ text, label = 'More info' }) {
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const wrapperRef = useRef(null);
  const open = hovered || pinned;

  useEffect(() => {
    if (!pinned) return undefined;
    const onPointerDown = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setPinned(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setPinned(false);
        setHovered(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [pinned]);

  return (
    <span ref={wrapperRef} className="relative inline-flex items-center align-middle">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setPinned((v) => !v);
        }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        className="text-ink-muted hover:text-accent focus:text-accent focus:outline-none rounded-full p-0.5 transition-colors"
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>

      {open && (
        <span
          role="tooltip"
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2.5 z-40 w-56 whitespace-normal text-left rounded-md border border-line-strong bg-ink px-2.5 py-2 text-[11px] font-normal leading-relaxed text-white shadow-md pointer-events-none"
        >
          {text}
        </span>
      )}
    </span>
  );
}

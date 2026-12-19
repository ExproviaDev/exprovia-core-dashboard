'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { inputClass } from './ui';

export type Choice = { key: string; label: string };

/**
 * A search box with a list of choices under it, like the location box of a job site. Only a choice from
 * the list can be picked. ↑ ↓ Enter and Esc work; the list floats over the form.
 * The parent finds the choices for what was typed (onSearch) and says what to show when there are none.
 */
export function SearchPicker({
  id,
  describedBy,
  invalid,
  placeholder,
  text,
  onSearch,
  choices,
  empty,
  onPick,
  onBlur,
}: {
  id: string;
  describedBy?: string;
  invalid?: boolean;
  placeholder?: string;
  text: string;
  onSearch: (text: string) => void;
  choices: Choice[];
  empty: ReactNode;
  onPick: (choice: Choice) => void;
  onBlur?: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const fresh = useRef(false);
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const active = Math.min(at, choices.length - 1);
  const listId = `${id}-list`;
  useEffect(() => {
    if (open) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active, listId]);

  const pick = (c: Choice) => {
    onPick(c);
    setOpen(false);
    setAt(0);
  };
  return (
    <div
      ref={box}
      className="relative"
      onBlur={(e) => {
        if (box.current?.contains(e.relatedTarget as Node)) return;
        setOpen(false);
        onBlur?.();
      }}
    >
      <input
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && choices.length ? `${listId}-${active}` : undefined}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        autoComplete="off"
        spellCheck={false}
        placeholder={placeholder}
        className={inputClass}
        value={text}
        onFocus={(e) => {
          fresh.current = true;
          e.currentTarget.select(); // typing replaces what is picked
          setOpen(true);
        }}
        onClick={(e) => {
          // the click that gave the focus drops the selection again
          if (fresh.current) e.currentTarget.select();
          fresh.current = false;
          setOpen(true);
        }}
        onChange={(e) => {
          onSearch(e.target.value);
          setAt(0);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            setOpen(true);
            setAt(Math.max(0, Math.min(choices.length - 1, active + (e.key === 'ArrowDown' ? 1 : -1))));
          } else if (e.key === 'Enter') {
            e.preventDefault(); // Enter picks; it must not submit the form
            if (open && choices[active]) pick(choices[active]);
          } else if (e.key === 'Escape' && open) {
            e.stopPropagation();
            setOpen(false);
          }
        }}
      />
      {open && (
        <div className="absolute inset-x-0 top-full z-30 mt-2 max-h-72 overflow-y-auto rounded-xl border border-line bg-surface p-1 shadow-xl">
          {choices.length === 0 ? (
            <p className="px-3 py-3 text-sm text-ink-faint">{empty}</p>
          ) : (
            <ul id={listId} role="listbox">
              {choices.map((c, i) => (
                <li
                  key={c.key}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onPointerDown={(e) => e.preventDefault()} // keep the focus in the box
                  onPointerMove={() => setAt(i)}
                  onClick={() => pick(c)}
                  className={`cursor-pointer rounded-lg px-3 py-2.5 text-sm ${
                    i === active ? 'bg-accent-soft text-accent' : 'text-ink'
                  }`}
                >
                  {c.label}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

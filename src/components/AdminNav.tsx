"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { NursingEdgePulseIcon } from "@/components/NursingEdgePulseIcon";
import { SignOutButton } from "@/components/SignOutButton";

export type AdminNavItem =
  | "dashboard"
  | "accounts"
  | "train"
  | "evidence"
  | "database"
  | "audit";

type DropdownItem = {
  id: AdminNavItem;
  href: string;
  label: string;
};

const CONTENTS_ITEMS: DropdownItem[] = [
  { id: "train", href: "/train", label: "Train" },
];

const SYSTEM_ITEMS: DropdownItem[] = [
  { id: "database", href: "/database", label: "Database" },
  { id: "audit", href: "/audit", label: "Audit" },
];

function navLinkClass(active: boolean): string {
  return `inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[10px] border-b-2 px-2 sm:px-3 text-base font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B7F86] ${
    active
      ? "border-[#0B7F86] bg-[#E8F5F5] font-semibold text-[#08666C]"
      : "border-transparent text-[#163A59] hover:bg-[#F7F9FA]"
  }`;
}

export function AdminNav({ current }: { current: AdminNavItem }) {
  const contentsActive = current === "train";
  const systemActive = current === "database" || current === "audit";

  return (
    <header className="sticky top-0 z-10 shrink-0 border-b border-[#D9E1E5] bg-white">
      <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-2 sm:px-6">
        <span className="inline-flex items-center gap-2 text-lg font-semibold text-[#163A59]">
          <NursingEdgePulseIcon className="h-5 w-5 text-[#0B7F86]" />
          Nursing Edge Admin
        </span>
        <div className="flex flex-wrap items-center gap-1">
          <nav aria-label="Admin" className="flex flex-wrap items-center gap-1">
            <Link
              href="/dashboard"
              aria-current={current === "dashboard" ? "page" : undefined}
              className={navLinkClass(current === "dashboard")}
            >
              <IconGrid />
              <span className="sr-only sm:hidden">Dashboard</span>
              <span className="hidden sm:inline">Dashboard</span>
            </Link>
            <Link
              href="/accounts"
              aria-current={current === "accounts" ? "page" : undefined}
              className={navLinkClass(current === "accounts")}
            >
              <IconUsers />
              <span className="sr-only sm:hidden">Accounts</span>
              <span className="hidden sm:inline">Accounts</span>
            </Link>
            <NavDropdown
              menuLabel="Contents"
              triggerLabel="Contents"
              active={contentsActive}
              items={CONTENTS_ITEMS}
              current={current}
              icon={<IconFolder />}
            />
            <Link
              href="/learning-evidence"
              aria-current={current === "evidence" ? "page" : undefined}
              className={navLinkClass(current === "evidence")}
            >
              <IconSignal />
              <span className="sr-only sm:hidden">Evidence</span>
              <span className="hidden sm:inline">Evidence</span>
            </Link>
            <NavDropdown
              menuLabel="System"
              triggerLabel="System"
              active={systemActive}
              items={SYSTEM_ITEMS}
              current={current}
              icon={<IconGear />}
            />
          </nav>
          <SignOutButton />
        </div>
      </div>
    </header>
  );
}

function NavDropdown({
  menuLabel,
  triggerLabel,
  active,
  items,
  current,
  icon,
}: {
  menuLabel: string;
  triggerLabel: string;
  active: boolean;
  items: DropdownItem[];
  current: AdminNavItem;
  icon: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [box, setBox] = useState<{ top: number; left: number; width: number } | null>(
    null,
  );
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) {
      return;
    }
    function place() {
      const button = buttonRef.current;
      if (!button) {
        return;
      }
      const rect = button.getBoundingClientRect();
      setBox({
        top: rect.bottom + 4,
        left: rect.left,
        width: Math.max(rect.width, 168),
      });
    }
    function onPointer(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Node)) {
        return;
      }
      if (buttonRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    place();
    window.addEventListener("mousedown", onPointer);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("mousedown", onPointer);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={triggerLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => setOpen((value) => !value)}
        className={navLinkClass(active)}
      >
        {icon}
        <span className="sr-only sm:hidden">{triggerLabel}</span>
        <span className="hidden sm:inline">{triggerLabel}</span>
        <Chevron open={open} />
      </button>
      {open && box
        ? createPortal(
            <div
              ref={menuRef}
              id={listId}
              role="menu"
              aria-label={menuLabel}
              style={{ top: box.top, left: box.left, minWidth: box.width }}
              className="fixed z-50 overflow-hidden rounded-[10px] border border-[#D9E1E5] bg-white py-1 shadow-lg"
            >
              {items.map((item) => {
                const selected = current === item.id;
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    role="menuitem"
                    aria-current={selected ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={`flex min-h-[48px] w-full items-center gap-2 px-3 py-2 text-left text-base ${
                      selected
                        ? "bg-[#E8F5F5] font-semibold text-[#08666C]"
                        : "text-[#163A59] hover:bg-[#F7F9FA]"
                    }`}
                  >
                    {submenuIcon(item.id)}
                    {item.label}
                  </Link>
                );
              })}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

function submenuIcon(id: AdminNavItem): ReactNode {
  switch (id) {
    case "train":
      return <IconTrain />;
    case "database":
      return <IconDatabase />;
    case "audit":
      return <IconAudit />;
    default:
      return null;
  }
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`hidden h-4 w-4 shrink-0 text-current sm:block ${open ? "rotate-180" : ""}`}
      aria-hidden="true"
    >
      <path
        d="M6 9.5 12 15.5 18 9.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconGrid() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
      <path
        d="M4.5 4.5h6v6h-6v-6Zm9 0h6v6h-6v-6Zm-9 9h6v6h-6v-6Zm9 0h6v6h-6v-6Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconUsers() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
      <path
        d="M9 11.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.5 1a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM4.5 19v-.5c0-2 2-3.5 4.5-3.5s4.5 1.5 4.5 3.5v.5M15 19v-.3c0-1.3 1.2-2.2 3-2.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconFolder() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
      <path
        d="M4.5 7.5 6 5.5h5.5l1.5 2h7v11.5h-16V7.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconSignal() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
      <path
        d="M5 16.5v-2.2M9.2 16.5V11M13.4 16.5V8.2M17.6 16.5V5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconGear() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
      <path
        d="M12 8.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="m12 4.5.6 2.2 2.3-.4.9 2.1 2.1.9-.4 2.3 2.2.6-.6 2.2-2.3.4-.9 2.1-2.1.9.4 2.3-2.2.6.6 2.2-2.3-.4-.9 2.1-2.1-.9.4-2.3-2.2-.6Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconTrain() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
      <path d="M8 6.5v11l9-5.5-9-5.5Z" fill="currentColor" />
    </svg>
  );
}

function IconDatabase() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
      <ellipse
        cx="12"
        cy="7"
        rx="7.5"
        ry="2.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="M4.5 7v10c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5V7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="M4.5 12c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
    </svg>
  );
}

function IconAudit() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
      <path
        d="M8 5.5h9.5a1.5 1.5 0 0 1 1.5 1.5v12.5H6.5a1.5 1.5 0 0 1-1.5-1.5V7a1.5 1.5 0 0 1 1.5-1.5H8Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M9.5 5.5V4a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1.5M8.5 11h7M8.5 14.5h7M8.5 18h4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
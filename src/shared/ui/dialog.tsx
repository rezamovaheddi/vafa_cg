"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { IconButton } from "./index";

type Props = {
  open: boolean;
  onClose: () => void;
  label: string;
  closeLabel: string;
  children: ReactNode;
};
export function Dialog({
  open,
  onClose,
  label,
  closeLabel,
  children,
  variant = "modal",
}: Props & { variant?: "modal" | "drawer" }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = ref.current!;
    if (open) node.showModal();
    else node.close();
    return () => node.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={variant}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="relative min-h-full">
        <IconButton
          aria-label={closeLabel}
          className="absolute top-4 end-4 z-10"
          onClick={onClose}
        >
          <X size={20} />
        </IconButton>
        {open && children}
      </div>
    </dialog>
  );
}
export function Modal(props: Props) {
  return <Dialog {...props} />;
}
export function Drawer(props: Props) {
  return <Dialog {...props} variant="drawer" />;
}

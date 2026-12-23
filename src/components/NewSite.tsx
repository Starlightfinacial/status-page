"use client";

import { useState } from "react";

import { openButtonClassName } from "@/components/MessageForm";
import { SiteForm } from "@/components/SiteForm";
import { cardClassName } from "@/lib/statusStyles";

export function NewSite() {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={openButtonClassName}>
        Add site
      </button>
    );
  }
  return (
    <div className={`${cardClassName} mt-5 p-5`}>
      <h3 className="mb-4 text-lg font-semibold tracking-tight">Add site</h3>
      <SiteForm onClose={() => setOpen(false)} />
    </div>
  );
}

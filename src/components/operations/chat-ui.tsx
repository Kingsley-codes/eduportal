"use client";

import { useState, type ChangeEvent } from "react";
import { ImagePlus } from "lucide-react";
import { secondaryClass, inputClass } from "@/lib/api";

export type ChatContent = { body: string; imageData?: string };

export function ImagePicker({ value, onChange }: { value?: string; onChange: (value?: string) => void }) {
  function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!/^(image\/(png|jpeg|webp))$/.test(file.type) || file.size > 2 * 1024 * 1024) {
      event.target.value = "";
      window.alert("Choose a PNG, JPEG, or WebP image up to 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => onChange(typeof reader.result === "string" ? reader.result : undefined);
    reader.readAsDataURL(file);
    event.target.value = "";
  }
  return <div className="flex h-11 shrink-0 items-center gap-1">
    <label title={value ? "Change attached image" : "Attach image"} aria-label={value ? "Change attached image" : "Attach image"} className={`${secondaryClass} size-11 cursor-pointer rounded-xl p-0`}><ImagePlus size={19} aria-hidden="true" /><input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" onChange={choose} /></label>
    {value && <button type="button" title="Remove attached image" aria-label="Remove attached image" className="inline-flex size-8 items-center justify-center rounded-lg text-muted hover:bg-tint hover:text-foreground" onClick={() => onChange(undefined)}>×</button>}
  </div>;
}

export function ChatMessage({
  body, imageData, createdAt, editedAt, deletedAt, own, canEdit, onSave, onDelete,
}: {
  body: string; imageData?: string | null; createdAt: string; editedAt?: string | null; deletedAt?: string | null;
  own: boolean; canEdit?: boolean; onSave?: (content: ChatContent) => Promise<void>; onDelete?: () => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(body);
  const [image, setImage] = useState(imageData ?? undefined);
  const [busy, setBusy] = useState(false);
  if (editing) return <form className="space-y-2" onSubmit={(event) => {
    event.preventDefault(); setBusy(true);
    void onSave?.({ body: draft, ...(image ? { imageData: image } : {}) }).then(() => setEditing(false)).finally(() => setBusy(false));
  }}><textarea className={inputClass} value={draft} onChange={(event) => setDraft(event.target.value)} rows={3} maxLength={2000} /><ImagePicker value={image} onChange={setImage} /><div className="flex gap-2"><button className={secondaryClass} disabled={busy}>Save</button><button type="button" className={secondaryClass} onClick={() => setEditing(false)}>Cancel</button></div></form>;
  return <div>
    {deletedAt ? <p className="text-sm italic opacity-70">Message deleted</p> : <>
      {body && <p className="whitespace-pre-wrap break-words text-sm">{body}</p>}
      {imageData && <img className="mt-2 max-h-72 max-w-full rounded-lg object-contain" src={imageData} alt="Image shared in chat" />}
      {editedAt && <span className="mt-1 block text-[10px] opacity-60">Edited</span>}
    </>}
    <p className="mt-1 text-[11px] opacity-65">{new Date(createdAt).toLocaleString()}</p>
    {own && canEdit && !deletedAt && <div className="mt-2 flex gap-2"><button type="button" className="text-xs underline" onClick={() => { setDraft(body); setImage(imageData ?? undefined); setEditing(true); }}>Edit</button><button type="button" className="text-xs underline" onClick={() => { if (window.confirm("Delete this message?")) void onDelete?.(); }}>Delete</button></div>}
  </div>;
}

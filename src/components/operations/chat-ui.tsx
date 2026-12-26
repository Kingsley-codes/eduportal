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
  return <div className="flex flex-wrap items-center gap-2">
    <label className={`${secondaryClass} inline-flex min-h-10 shrink-0 cursor-pointer items-center justify-center gap-2 px-3 py-1 text-xs`}><ImagePlus size={16} aria-hidden="true" />{value ? "Change image" : "Attach image"}<input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" onChange={choose} /></label>
    {value && <><span className="text-xs text-muted">Image attached</span><button type="button" className="text-xs underline" onClick={() => onChange(undefined)}>Remove image</button></>}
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

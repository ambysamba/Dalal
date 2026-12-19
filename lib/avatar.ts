"use client";
import { createClient } from "@/lib/supabase/client";

const TAILLE = 320; // px, suffisant pour un avatar net sur écran Retina

/** Recadre au carré, réduit et compresse l'image côté téléphone (≈ 30–60 Ko). */
export async function preparerImage(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("Image illisible"));
      i.src = url;
    });
    const cote = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = (img.naturalWidth - cote) / 2;
    const sy = (img.naturalHeight - cote) / 2;
    const canvas = document.createElement("canvas");
    canvas.width = TAILLE;
    canvas.height = TAILLE;
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, sx, sy, cote, cote, 0, 0, TAILLE, TAILLE);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Conversion impossible"))), "image/jpeg", 0.85)
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function envoyerAvatar(userId: string, file: File): Promise<string> {
  const supabase = createClient();
  const blob = await preparerImage(file);
  const path = `${userId}/avatar-${Date.now()}.jpg`;
  const { error } = await supabase.storage.from("avatars").upload(path, blob, { contentType: "image/jpeg", upsert: true });
  if (error) throw error;
  // supprime les anciennes photos
  const { data: anciens } = await supabase.storage.from("avatars").list(userId);
  const aSupprimer = (anciens ?? []).map((f) => `${userId}/${f.name}`).filter((p) => p !== path);
  if (aSupprimer.length) await supabase.storage.from("avatars").remove(aSupprimer);
  const { error: e2 } = await supabase.from("profiles").update({ avatar_path: path }).eq("id", userId);
  if (e2) throw e2;
  return path;
}

export async function retirerAvatar(userId: string) {
  const supabase = createClient();
  const { data } = await supabase.storage.from("avatars").list(userId);
  if (data?.length) await supabase.storage.from("avatars").remove(data.map((f) => `${userId}/${f.name}`));
  await supabase.from("profiles").update({ avatar_path: null }).eq("id", userId);
}

export async function urlAvatar(path: string | null | undefined): Promise<string | null> {
  if (!path) return null;
  const { data } = await createClient().storage.from("avatars").createSignedUrl(path, 60 * 60);
  return data?.signedUrl ?? null;
}

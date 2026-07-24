// F-026: Sertifika/lisans belgeleri.
//
// Belge Storage'daki private "certificates" kovasında <trainer_id>/<dosya>
// yolunda tutulur; trainer_certificates.document_url bu YOLU saklar (public
// URL değil). Görüntülemek için imzalı URL üretilir.

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { VerificationStatus } from "@/types";

const BUCKET = "certificates";

export type MyCertificate = {
  id: string;
  title: string;
  issuer: string | null;
  issuedAt: string | null;
  documentPath: string | null;
  status: VerificationStatus;
  reviewNote: string | null;
  createdAt: string;
};

export function useMyCertificates(trainerId: string | undefined) {
  return useQuery({
    queryKey: ["my-certificates", trainerId],
    enabled: !!trainerId,
    queryFn: async (): Promise<MyCertificate[]> => {
      const { data, error } = await supabase
        .from("trainer_certificates")
        .select("id, title, issuer, issued_at, document_url, status, review_note, created_at")
        .eq("trainer_id", trainerId as string)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((c) => ({
        id: c.id,
        title: c.title,
        issuer: c.issuer,
        issuedAt: c.issued_at,
        documentPath: c.document_url,
        status: c.status,
        reviewNote: c.review_note,
        createdAt: c.created_at,
      }));
    },
  });
}

export type PickedFile = {
  uri: string;
  name: string;
  mimeType: string | null;
};

export type AddCertificateInput = {
  title: string;
  issuer: string | null;
  file: PickedFile | null;
};

export function useAddCertificate(trainerId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: AddCertificateInput) => {
      if (!trainerId) throw new Error("Oturum yok");

      let path: string | null = null;

      if (input.file) {
        // Dosya adını güvenli hale getir; yol mutlaka trainer_id ile başlamalı
        // (Storage RLS ilk klasör segmentini sahiplik olarak kontrol ediyor).
        const safe = input.file.name.replace(/[^\w.\-]+/g, "_");
        path = `${trainerId}/${Date.now()}-${safe}`;

        const res = await fetch(input.file.uri);
        const blob = await res.blob();

        const { error: upErr } = await supabase.storage
          .from(BUCKET)
          .upload(path, blob, {
            contentType: input.file.mimeType ?? "application/octet-stream",
            upsert: false,
          });
        if (upErr) throw upErr;
      }

      const { error } = await supabase.from("trainer_certificates").insert({
        trainer_id: trainerId,
        title: input.title,
        issuer: input.issuer,
        document_url: path,
        // status varsayılanı 'pending' — onay dışarıdan (yönetim) yapılır
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-certificates", trainerId] });
      qc.invalidateQueries({ queryKey: ["trainer-detail", trainerId] });
    },
  });
}

export function useDeleteCertificate(trainerId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (cert: MyCertificate) => {
      // Önce satır, sonra dosya. Dosya silinemezse (yetim kalırsa) akışı
      // bozmuyoruz — kayıt gitmiş olur.
      const { error } = await supabase
        .from("trainer_certificates")
        .delete()
        .eq("id", cert.id);
      if (error) throw error;

      if (cert.documentPath) {
        await supabase.storage.from(BUCKET).remove([cert.documentPath]);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-certificates", trainerId] });
      qc.invalidateQueries({ queryKey: ["trainer-detail", trainerId] });
    },
  });
}

/** Private kovadaki belgeyi görüntülemek için kısa ömürlü imzalı URL. */
export async function getCertificateUrl(path: string): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(path, 60 * 10);
  if (error) return null;
  return data.signedUrl;
}

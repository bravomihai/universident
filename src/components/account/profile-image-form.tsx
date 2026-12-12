"use client";

import { useUiMessages, useUiFeedback } from "@/components/layout/language-provider";
import { useRouter } from "@/components/navigation/use-app-router";
import { Pencil } from "lucide-react";
import {
  type ChangeEvent,
  type SubmitEvent,
  useId,
  useRef,
  useState,
} from "react";

import { ProfileAvatar } from "@/components/ui/profile-avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  MAX_PROFILE_IMAGE_BYTES,
  validateProfileImage,
} from "@/lib/student-profile/profile-image-validation";

type ProfileImageFormProps = {
  name: string;
  initialImageUrl: string | null;
  uploadUrl: "/api/student-profile/image" | "/api/profil-pacient/image";
  canUpload?: boolean;
  unavailableMessage?: string;
};

type ImageResponse = {
  error?: string;
  imageUrl?: string | null;
};

export function ProfileImageForm({
  name,
  initialImageUrl,
  uploadUrl,
  canUpload = true,
  unavailableMessage,
}: ProfileImageFormProps) {
  const localizeFeedback = useUiFeedback();
  const ui = useUiMessages();
  const router = useRouter();
  const imageErrorId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [currentImageUrl, setCurrentImageUrl] = useState(initialImageUrl);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [invalidFile, setInvalidFile] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  function resetSelection() {
    setSelectedFile(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  function handleOpenChange(nextOpen: boolean) {
    if (isPending) return;
    if (!nextOpen) {
      resetSelection();
      setInvalidFile(false);
      setErrorMessage(null);
    }
    setOpen(nextOpen);
  }

  async function selectImage(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    setSelectedFile(null);
    setInvalidFile(false);
    setErrorMessage(null);
    setStatusMessage(null);
    if (!file) return;

    let valid = false;
    try {
      if (file.size <= MAX_PROFILE_IMAGE_BYTES) {
        valid = validateProfileImage(new Uint8Array(await file.arrayBuffer())).ok;
      }
    } catch {
      // An unreadable file uses the same feedback as an invalid image.
    }

    if (inputRef.current !== input || input.files?.[0] !== file) return;
    if (!valid) {
      resetSelection();
      setInvalidFile(true);
      return;
    }

    setSelectedFile(file);
  }

  async function uploadImage(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedFile || !canUpload || isPending) return;

    setIsPending(true);
    setErrorMessage(null);
    setStatusMessage(null);

    const formData = new FormData();
    formData.set("image", selectedFile);

    try {
      const response = await fetch(uploadUrl, {
        method: "PUT",
        body: formData,
      });
      const result = (await response.json()) as ImageResponse;

      if (!response.ok || !result.imageUrl) {
        setErrorMessage(
          result.error ?? "Fotografia nu a putut fi salvată.",
        );
        return;
      }

      setCurrentImageUrl(result.imageUrl);
      resetSelection();
      setStatusMessage("Fotografia de profil a fost salvată.");
      setOpen(false);
      router.refresh();
    } catch {
      setErrorMessage(
        "A apărut o eroare de conexiune. Încearcă din nou.",
      );
    } finally {
      setIsPending(false);
    }
  }

  async function deleteImage() {
    if (!currentImageUrl || isPending) return;

    setIsPending(true);
    setInvalidFile(false);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const response = await fetch(uploadUrl, {
        method: "DELETE",
      });
      const result = (await response.json()) as ImageResponse;

      if (!response.ok) {
        setErrorMessage(
          result.error ?? "Fotografia nu a putut fi ștearsă.",
        );
        return;
      }

      setCurrentImageUrl(null);
      resetSelection();
      setStatusMessage(
        "Fotografia a fost ștearsă. Profilul folosește din nou inițialele.",
      );
      setOpen(false);
      router.refresh();
    } catch {
      setErrorMessage(
        "A apărut o eroare de conexiune. Încearcă din nou.",
      );
    } finally {
      setIsPending(false);
    }
  }

  const dialogTitle = ui("Schimbă fotografia de profil");

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label={dialogTitle}
          className="group relative flex shrink-0 cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <ProfileAvatar name={name} imageUrl={currentImageUrl} className="size-16 text-xl sm:size-20 sm:text-2xl" />
          <span className="absolute -right-0.5 -bottom-0.5 inline-flex size-6 items-center justify-center rounded-full border bg-background/85 text-foreground transition group-hover:bg-background group-focus-visible:bg-background" aria-hidden="true">
            <Pencil className="size-3" />
          </span>
        </button>
      </DialogTrigger>
      <span className="sr-only" role="status">{statusMessage ? localizeFeedback(statusMessage) : null}</span>
      <DialogContent
        aria-describedby={undefined}
        showCloseButton={false}
      >
        <DialogTitle className="sr-only">{dialogTitle}</DialogTitle>
        <form className="grid gap-2 sm:grid-cols-2" onSubmit={uploadImage}>
          <input
            ref={inputRef}
            name="image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={!canUpload || isPending}
            onChange={selectImage}
            hidden
          />
          <Button
            type="button"
            variant="outline"
            disabled={!canUpload || isPending}
            aria-invalid={invalidFile || undefined}
            aria-describedby={invalidFile ? imageErrorId : undefined}
            onClick={() => inputRef.current?.click()}
          >
            {ui("Alege fotografia")}
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={!currentImageUrl || isPending}
            onClick={() => void deleteImage()}
          >
            {ui("Șterge fotografia")}
          </Button>
          <Button
            type="submit"
            className="w-full sm:col-span-2"
            disabled={!selectedFile || !canUpload || isPending}
            aria-label={isPending ? undefined : ui("Salvează fotografia")}
          >
            {isPending ? ui("Se salvează...") : ui("Salvează")}
          </Button>
          {selectedFile ? (
            <p role="status" className="sr-only">{selectedFile.name}</p>
          ) : null}
          {invalidFile ? (
            <p id={imageErrorId} role="alert" className="text-xs text-destructive sm:col-span-2">
              {ui("Alege o imagine JPEG, PNG sau WebP validă, de maximum 2 MB, cu fiecare latură între 64 și 4096 px.")}
            </p>
          ) : null}
          {!canUpload && unavailableMessage ? (
            <p className="text-xs text-muted-foreground sm:col-span-2">{unavailableMessage}</p>
          ) : null}
          {errorMessage ? (
            <p role="alert" className="text-sm text-destructive sm:col-span-2">{localizeFeedback(errorMessage)}</p>
          ) : null}
        </form>
      </DialogContent>
    </Dialog>
  );
}

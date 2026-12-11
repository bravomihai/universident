"use client";

import { useUiMessages, useUiFeedback } from "@/components/layout/language-provider";
import { ImagePlus, Trash2 } from "lucide-react";
import { useRouter } from "@/components/navigation/use-app-router";
import {
  type ChangeEvent,
  type SubmitEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import { ProfileAvatar } from "@/components/ui/profile-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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
  const imageInputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [currentImageUrl, setCurrentImageUrl] = useState(initialImageUrl);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [invalidFile, setInvalidFile] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function resetSelection() {
    setSelectedFile(null);
    setPreviewUrl(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function selectImage(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    setSelectedFile(null);
    setPreviewUrl(null);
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
    setPreviewUrl(URL.createObjectURL(file));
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
      router.refresh();
    } catch {
      setErrorMessage(
        "A apărut o eroare de conexiune. Încearcă din nou.",
      );
    } finally {
      setIsPending(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={uploadImage}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <ProfileAvatar
          name={name}
          imageUrl={previewUrl ?? currentImageUrl}
          className="size-24 text-2xl"
        />

        <div className="min-w-0 flex-1 space-y-2">
          <Label htmlFor={imageInputId}>{ui("Alege fotografia")}</Label>
          <Input
            ref={inputRef}
            id={imageInputId}
            name="image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={!canUpload || isPending}
            aria-invalid={invalidFile || undefined}
            aria-describedby={invalidFile ? `${imageInputId}-error` : undefined}
            onChange={selectImage}
          />
          {invalidFile ? (
            <p id={`${imageInputId}-error`} role="alert" className="text-xs text-destructive">
              {ui("Alege o imagine JPEG, PNG sau WebP validă, de maximum 2 MB, cu fiecare latură între 64 și 4096 px.")}
            </p>
          ) : null}
          {!canUpload && unavailableMessage ? (
            <p className="text-xs text-muted-foreground">
              {unavailableMessage}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          type="submit"
          disabled={!selectedFile || !canUpload || isPending}
        >
          <ImagePlus aria-hidden="true" />
          {isPending ? ui("Se salvează...") : ui("Salvează fotografia")}
        </Button>

        {currentImageUrl ? (
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => void deleteImage()}
          >
            <Trash2 aria-hidden="true" />
            {ui("Șterge fotografia")}
          </Button>
        ) : null}
      </div>

      {errorMessage ? (
        <p role="alert" className="text-sm text-destructive">
          {localizeFeedback(errorMessage)}
        </p>
      ) : null}

      {statusMessage ? (
        <p role="status" className="text-sm text-foreground">
          {localizeFeedback(statusMessage)}
        </p>
      ) : null}
    </form>
  );
}

import { getUiMessages } from "@/lib/language/server";
import { ProfileImageForm } from "@/components/account/profile-image-form";

type StudentProfileImageFormProps = {
  name: string;
  hasProfile: boolean;
  initialImageUrl: string | null;
};

export async function StudentProfileImageForm({
  name,
  hasProfile,
  initialImageUrl,
}: StudentProfileImageFormProps) {
  const ui = await getUiMessages();
  return (
    <ProfileImageForm
      name={name}
      initialImageUrl={initialImageUrl}
      uploadUrl="/api/student-profile/image"
      canUpload={hasProfile}
      unavailableMessage={ui("Salvează informațiile profesionale înainte de fotografie.")}
    />
  );
}

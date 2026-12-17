import { Suspense } from "react";
import { DotLoader } from "@/components/ui/feedback";
import { OAuthCallback } from "./oauth-callback";

export default function SocialCallbackPage({ params }: PageProps<"/creator/social/callback/[platform]">) {
  return (
    <Suspense fallback={<DotLoader label="Linking your account" />}>
      <OAuthCallback params={params} />
    </Suspense>
  );
}

import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import endpoint from "@/api/endpoint";
import { OnboardingButton } from "@/pages/onboarding/components/onboarding-card";
import useFetcher from "@/hooks/use-fetcher";
import type { IBeneficiary } from "@/utility/interface";
import { authService } from "@/utility/auth-service";

/** The email of the account signed in on this browser, if any. */
function signedInEmail(): string | null {
  const email = authService.getAuthData()?.user?.email;
  return typeof email === "string" && email ? email : null;
}

interface AcceptInviteButtonsProps {
  data: IBeneficiary;
}

function AcceptInviteButtons({ data }: AcceptInviteButtonsProps) {
  const navigate = useNavigate();
  const { trigger, isMutating } = useFetcher(endpoint.acceptInvite);

  const currentEmail = signedInEmail();
  // Only the invited person may accept; the API refuses anyone else too.
  const wrongAccount =
    currentEmail !== null &&
    currentEmail.toLowerCase() !== String(data?.email ?? "").toLowerCase();

  const handleAcceptInvitation = async () => {
    if (isMutating || wrongAccount) return;
    try {
      const result = await trigger({ invite_id: data?._id });
      if (result.success) {
        toast.success(result?.message);
        navigate("/login");
      }
    } catch {
      // The request helper has already shown the error.
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {wrongAccount ? (
        <p
          role="alert"
          className="rounded-2xl bg-fill-neutral-weak px-4 py-3 text-center font-inter text-sm text-text-neutral-strong"
        >
          You’re signed in as{" "}
          <span className="break-all font-medium">{currentEmail}</span>. This
          invitation is for a different account. Log out, then open the link
          again to accept it.
        </p>
      ) : null}
      <div className="flex flex-col-reverse items-stretch justify-center gap-3 sm:flex-row sm:justify-center">
        <OnboardingButton
          type="button"
          variant="outline"
          disabled
          className="sm:min-w-[120px]"
        >
          Cancel
        </OnboardingButton>
        <OnboardingButton
          type="button"
          onClick={handleAcceptInvitation}
          className="sm:min-w-[160px]"
          disabled={isMutating || wrongAccount}
        >
          {isMutating ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Accepting...
            </>
          ) : (
            "Accept invite"
          )}
        </OnboardingButton>
      </div>
    </div>
  );
}

export default AcceptInviteButtons;

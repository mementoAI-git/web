"use client";

import { useEffect, useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { CheckIcon, TimesIcon } from "@/components/icons";
import { AuthLoader } from "@/components/auth-loader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import endpoint from "@/api/endpoint";
import useFetcher from "@/hooks/use-fetcher";
import { useStore } from "@/hooks/use-store";
import AuthLayout from "../components/layout";
import { extractSession } from "@/api/contract-adapter";
import { authService } from "@/utility/auth-service";

export default function ConfirmEmailPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { unsetAuth, setAuth } = useStore();
  const { trigger, data, error } = useFetcher(endpoint.verifyEmail);
  const { trigger: sendLink, isMutating: sending } = useFetcher(
    endpoint.sendLink,
  );
  const email = searchParams.get("email");
  const token = searchParams.get("token");

  useEffect(() => {
    if (!token) {
      navigate("/login");
    }
  }, [token, navigate]);

  const handleResendLink = () => {
    if (!email) {
      navigate("/login");
      return;
    }
    sendLink({ email, type: "verify", delivery: "code" })
      .then((result) => {
        if (result?.data?.email) {
          navigate(
            `/verify-email?email=${encodeURIComponent(result.data.email)}`,
            { state: { verificationSentAt: Date.now() } },
          );
        }
      })
      .catch(() => navigate("/login"));
  };

  // Verify each link once. A second run (a re-render, or React's development
  // double effect) would sign out the session the first run just saved.
  const verifiedToken = useRef<string | null>(null);
  useEffect(() => {
    if (token && verifiedToken.current !== token) {
      verifiedToken.current = token;
      // Sign out any other account first: the request helper saves the new
      // session as soon as verification succeeds, so signing out afterwards
      // would end the session the member just got.
      const signedInEmail = authService.getAuthData()?.user?.email;
      const otherAccount =
        typeof signedInEmail === "string" &&
        (!email || signedInEmail.toLowerCase() !== email.toLowerCase());
      const signOutPrevious = otherAccount ? unsetAuth?.() : undefined;
      Promise.resolve(signOutPrevious)
        .then(() => trigger({ token }))
        .then((res) => {
          const session = extractSession(res);
          if (session) setAuth?.(session);
        })
        .catch((err) => {
          console.error(err);
        });
    }
  }, [token, email, trigger, unsetAuth, setAuth]);

  if (error) {
    return (
      <AuthLayout
        title="Email verification failed"
        className="error"
        icon={<TimesIcon width={32} height={32} />}
        subtitle="We couldn’t verify your email. Please try again or request a new verification code."
      >
        <Card className="border border-v3-stroke-weak bg-v3-fill-weaker/30 py-0 shadow-none">
          <CardContent className="p-4 sm:p-5">
            <Button
              type="button"
              className="h-11 w-full rounded-full"
              disabled={sending}
              onClick={handleResendLink}
            >
              {sending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Sending...
                </>
              ) : (
                "Send verification code"
              )}
            </Button>
          </CardContent>
        </Card>
      </AuthLayout>
    );
  }
  if (data) {
    return (
      <AuthLayout
        title="Email verified successfully"
        className="success"
        icon={<CheckIcon width={32} height={32} />}
        subtitle="Your email has been confirmed. Continue to complete your onboarding."
      >
        <Card className="border border-v3-stroke-weak bg-v3-fill-weaker/30 py-0 shadow-none">
          <CardContent className="p-4 sm:p-5">
            <Button asChild className="h-11 w-full rounded-full">
              <Link to="/onboarding">Continue</Link>
            </Button>
          </CardContent>
        </Card>
      </AuthLayout>
    );
  }
  return <AuthLoader title="Verifying your email, please wait…" />;
}

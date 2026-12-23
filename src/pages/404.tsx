import { useNavigate } from "react-router-dom";
import { ErrorState } from "@/components/error-state";
import { LostCompassArt } from "@/components/error-art";

export default function NotFoundPage() {
  const navigate = useNavigate();

  const handleGoBack = () => {
    if (typeof window.history.state?.idx === "number" && window.history.state.idx > 0) navigate(-1);
    else navigate("/overview", { replace: true });
  };

  return (
    <ErrorState
      art={<LostCompassArt />}
      eyebrow="Error 404"
      title="This page wandered off"
      description="The link may be old, or the page has moved."
      primaryLabel="Overview"
      onBack={handleGoBack}
      onPrimary={() => navigate("/overview")}
    />
  );
}

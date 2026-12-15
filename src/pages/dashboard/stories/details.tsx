import { useEffect } from "react";
import useSWR from "swr";
import Spinner from "@/components/spinner";
import endpoint from "@/api/endpoint";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { StoryUnavailable } from "@/components/story-unavailable";
import { isUnavailablePublicLink } from "@/lib/public-link-status";
import { useModal } from "@/hooks/use-modal";
import { useStoryMobileViewport } from "@/components/modal/memory/story-reader-utils";
import StoriesPage from "./index";
import MobileStoryDetails from "./mobile-details";

/** Existing story links use the same viewer as the stories library. */
export default function StoriesDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, error, isLoading } = useSWR(id ? `${endpoint.memories}/${id}` : null, {
    shouldRetryOnError: false,
  });
  // Deleted, never existed or not shared with them: say so, like public links do.
  // Other failures still open the viewer, which offers its own retry.
  const unavailable = Boolean(error) && isUnavailablePublicLink(error);
  const isReflection = Boolean(data?.data?.prompt_type);
  useEffect(() => {
    if (isReflection && id)
      navigate(`/chat/reflection/${id}`, { replace: true });
  }, [isReflection, id, navigate]);
  const { open, close } = useModal();
  const isMobile = useStoryMobileViewport();

  useEffect(() => {
    if (isLoading || isReflection || unavailable || isMobile || !id) return;
    open?.("view-memory", { memoryId: id });
    return () => close?.("view-memory");
  }, [id, isMobile, open, close, isLoading, isReflection, unavailable]);

  if (isLoading || isReflection) return <div role="status" aria-label="Opening story" className="flex flex-1 items-center justify-center"><Spinner loading /></div>;
  if (unavailable)
    return (
      <StoryUnavailable description="It may have been deleted, or it isn’t shared with you. Deleted stories stay in My Stories under Deleted for 14 days.">
        <Button asChild variant="outline">
          <Link to="/stories">Go to My Stories</Link>
        </Button>
      </StoryUnavailable>
    );
  return isMobile ? <MobileStoryDetails /> : <StoriesPage />;
}

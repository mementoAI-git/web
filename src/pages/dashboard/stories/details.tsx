import { useEffect, useRef } from "react";
import useSWR from "swr";
import Spinner from "@/components/spinner";
import endpoint from "@/api/endpoint";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { StoryUnavailable } from "@/components/story-unavailable";
import { isUnavailablePublicLink } from "@/lib/public-link-status";
import { useModal } from "@/hooks/use-modal";
import { useStoryMobileViewport } from "@/components/modal/memory/story-reader-utils";
import StoriesPage from "./index";
import MobileStoryDetails from "./mobile-details";
import { storyRecording } from "@/features/recording/story-recording";
import type { IMemory } from "@/utility/interface";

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
  const { open, close, state: modals } = useModal();
  const isMobile = useStoryMobileViewport();
  const location = useLocation();
  // Closing the story (or its recording) returns to the page it was opened from, not to
  // the library this address shows behind it. A link opened directly has no page behind it.
  const storyOpen = Boolean(
    modals?.some((modal) => modal.name === "view-memory" || modal.name === "file-preview"),
  );
  const wasOpen = useRef(false);
  useEffect(() => {
    if (storyOpen) {
      wasOpen.current = true;
      return;
    }
    if (!wasOpen.current) return;
    wasOpen.current = false;
    if (location.key === "default") navigate("/stories", { replace: true });
    else navigate(-1);
  }, [storyOpen, location.key, navigate]);
  // On phones a recording opens straight to its player over the library; computers hand off in the viewer.
  const story = data?.data as IMemory | undefined;
  const recording =
    isMobile && story && story.status !== "deleted" ? storyRecording(story) : undefined;
  // Keyed on ids, so a background refresh doesn't reopen the player and restart it.
  const latest = useRef({ recording, story });
  latest.current = { recording, story };
  const recordingId = recording?._id;
  useEffect(() => {
    const { recording: file, story: current } = latest.current;
    if (!recordingId || !file || !current) return;
    open?.("file-preview", { files: [file], title: current.title, storyId: current._id });
    return () => close?.("file-preview");
  }, [recordingId, id, open, close]);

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
  return isMobile && !recording ? <MobileStoryDetails /> : <StoriesPage />;
}

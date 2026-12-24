import { describe, expect, it } from "vitest";
import { profileHandle } from "./social-handles";

describe("profileHandle", () => {
  it("reads the handle out of a profile link", () => {
    expect(profileHandle("x", "https://x.com/groot")).toBe("@groot");
    expect(profileHandle("linkedin", "https://www.linkedin.com/in/groot/")).toBe("groot");
    expect(profileHandle("youtube", "https://www.youtube.com/@groot")).toBe("@groot");
    expect(profileHandle("bluesky", "https://bsky.app/profile/groot.bsky.social")).toBe("@groot.bsky.social");
  });

  it("leaves a value that isn't a link alone", () => {
    expect(profileHandle("x", "groot")).toBe("groot");
  });
});

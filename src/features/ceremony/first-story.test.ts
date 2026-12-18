import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { server } from "@/test";
import { shouldCelebrateFirstStory } from "./first-story";

const API = "http://localhost:3000/api";
const stories = (totalDocs: number) =>
  server.use(http.get(`${API}/memories/stories`, () => HttpResponse.json({ success: true, data: { totalDocs, docs: [] } })));

describe("first story celebration", () => {
  beforeEach(() => localStorage.clear());

  it("celebrates the very first story once per account", async () => {
    stories(1);
    expect(await shouldCelebrateFirstStory("u1")).toBe(true);
    expect(await shouldCelebrateFirstStory("u1")).toBe(false);
  });

  it("doesn't celebrate later stories", async () => {
    stories(3);
    expect(await shouldCelebrateFirstStory("u2")).toBe(false);
    expect(await shouldCelebrateFirstStory(undefined)).toBe(false);
  });
});

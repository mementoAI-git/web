import { AxiosError, type AxiosResponse } from "axios";
import { describe, expect, it } from "vitest";
import { memberFacingError } from "./fetcher";

function failed(status: number, data: unknown) {
  const error = new AxiosError(`Request failed with status code ${status}`);
  error.response = { status, data } as AxiosResponse;
  return error as AxiosError<never>;
}

describe("memberFacingError", () => {
  it("keeps messages the API wrote for members", () => {
    expect(memberFacingError(failed(400, { message: "This email has already been invited" }))).toBe(
      "This email has already been invited",
    );
    expect(memberFacingError(failed(503, { message: "Payments are unavailable right now. Please try again later." }))).toBe(
      "Payments are unavailable right now. Please try again later.",
    );
  });

  it("replaces raw server wording", () => {
    expect(memberFacingError(failed(500, { message: "Internal server error" }))).toBe(
      "Something went wrong on our side. Please try again.",
    );
    expect(memberFacingError(failed(502, "<html>Bad gateway</html>"))).toBe(
      "Something went wrong on our side. Please try again.",
    );
  });

  it("explains a lost connection", () => {
    expect(memberFacingError(new AxiosError("Network Error") as AxiosError<never>)).toMatch(/connection/);
  });
});

import { render } from "@testing-library/react";
import { toast } from "sonner";
import { publishPhrases, translatePhrase } from "./phrases";
import { Phrasebook } from "./phrasebook";
import { translateToasts } from "./translate-toasts";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn(), message: vi.fn(), loading: vi.fn() } }));

describe("phrases", () => {
  afterEach(() => {
    publishPhrases("ui", new Map());
    publishPhrases("test", new Map());
  });

  it("returns the English text until a translation is published", () => {
    expect(translatePhrase("Overview")).toBe("Overview");
    publishPhrases("test", new Map([["Overview", "Resumen"]]));
    expect(translatePhrase("Overview")).toBe("Resumen");
    expect(translatePhrase("Not listed")).toBe("Not listed");
  });

  it("lists each label under its English text", () => {
    render(<Phrasebook />);
    expect(translatePhrase("People & Groups")).toBe("People & Groups");
    publishPhrases("ui", new Map([["People & Groups", "Personas y grupos"]]));
    expect(translatePhrase("People & Groups")).toBe("Personas y grupos");
  });

  it("shows fixed pop-up messages in the chosen language, leaving other content alone", () => {
    const success = toast.success;
    translateToasts();
    publishPhrases("test", new Map([["Saved", "Guardado"], ["All done", "Todo listo"]]));
    toast.success("Saved", { description: "All done", duration: 10 });
    expect(success).toHaveBeenCalledWith("Guardado", { description: "Todo listo", duration: 10 });
    toast.success("Something new");
    expect(success).toHaveBeenLastCalledWith("Something new", undefined);
  });
});

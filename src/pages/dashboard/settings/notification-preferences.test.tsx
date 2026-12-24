import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SWRConfig } from "swr";
import { put } from "@/api/mutations";
import { browserPushState, turnOnBrowserPush } from "@/features/notifications/web-push";
import { NotificationRows } from "./notification-preferences";

vi.mock("@/api/mutations", () => ({ put: vi.fn() }));
vi.mock("@/features/notifications/web-push", () => ({
  browserPushState: vi.fn(),
  turnOnBrowserPush: vi.fn(),
  turnOffBrowserPush: vi.fn(),
  needsHomeScreen: () => false,
}));

const preferences = { message: "", data: { daily_reminder: { enabled: false, time: "20:30", timezone: "UTC" } } };

function renderRows() {
  return render(
    <SWRConfig value={{ provider: () => new Map(), fetcher: () => Promise.resolve(preferences) }}>
      <NotificationRows />
    </SWRConfig>,
  );
}

describe("NotificationRows", () => {
  afterEach(() => vi.clearAllMocks());

  it("explains when the browser can't show notifications and keeps both switches off", async () => {
    vi.mocked(browserPushState).mockResolvedValue("unsupported");
    renderRows();
    expect(await screen.findByText("This browser can’t show notifications.")).toBeInTheDocument();
    expect(screen.getByRole("switch", { name: /Browser notifications/ })).toBeDisabled();
    expect(screen.getByRole("switch", { name: /Daily reflection reminder/ })).toBeDisabled();
  });

  it("turns on browser notifications, then saves a reminder in this device's time zone", async () => {
    const user = userEvent.setup();
    vi.mocked(browserPushState).mockResolvedValue("off");
    vi.mocked(turnOnBrowserPush).mockResolvedValue("on");
    vi.mocked(put).mockImplementation(async (_url, body) => ({ data: (body as typeof preferences.data) }));
    renderRows();
    const push = await screen.findByRole("switch", { name: /Browser notifications/ });
    await waitFor(() => expect(push).toBeEnabled());
    await user.click(push);
    expect(turnOnBrowserPush).toHaveBeenCalled();
    const reminder = screen.getByRole("switch", { name: /Daily reflection reminder/ });
    await waitFor(() => expect(reminder).toBeEnabled());
    await user.click(reminder);
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    expect(put).toHaveBeenCalledWith("/notification-preferences", { daily_reminder: { enabled: true, time: "20:30", timezone } });
    expect(await screen.findByLabelText("Reminder time")).toHaveValue("20:30");
  });
});

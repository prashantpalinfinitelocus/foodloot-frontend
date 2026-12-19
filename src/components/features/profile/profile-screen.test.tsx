import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HAPTICS } from "@/lib/utils/haptics";

import { ProfileScreen } from "./profile-screen";

const updateProfile = vi.fn();

vi.mock("@/actions/answers.actions", () => ({
  getAnswersAction: vi.fn().mockResolvedValue({ ok: true, data: {} }),
  saveAnswersAction: vi.fn(),
}));

vi.mock("@/components/common/app-data", () => ({
  useAppData: () => ({
    user: {
      name: "Aarav Sharma",
      mobile: "9876543210",
      email: "aarav@email.com",
      address: "Flat 4B",
      city: "Mumbai",
      pinCode: "400050",
    },
    updateProfile,
  }),
}));

const vibrate = vi.fn(() => true);

beforeEach(() => {
  updateProfile.mockReset();
  vibrate.mockClear();
  Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true });
});

afterEach(() => {
  Reflect.deleteProperty(navigator, "vibrate");
});

describe("ProfileScreen", () => {
  it("shows the saved profile with a read-only mobile number", () => {
    render(<ProfileScreen />);

    expect(screen.getByRole("heading", { level: 1, name: "My profile" })).toBeInTheDocument();
    expect(screen.getByText("So your rewards reach the right person.")).toBeInTheDocument();
    expect(screen.getByLabelText("Your name*")).toHaveValue("Aarav Sharma");
    expect(screen.getByLabelText("Mobile number")).toHaveAttribute("readonly");
    expect(screen.getByLabelText("Address (optional)")).toHaveValue("Flat 4B");
    expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled();
  });

  it("blocks saving without a name", async () => {
    render(<ProfileScreen />);
    await userEvent.clear(screen.getByLabelText("Your name*"));
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(screen.getByText("Please enter your name.")).toBeInTheDocument();
    expect(updateProfile).not.toHaveBeenCalled();
    expect(vibrate).toHaveBeenCalledWith([...HAPTICS.error]);
  });

  it("saves edits and confirms with a toast", async () => {
    updateProfile.mockResolvedValue({ ok: true });
    render(<ProfileScreen />);
    await userEvent.clear(screen.getByLabelText("City (optional)"));
    await userEvent.type(screen.getByLabelText("City (optional)"), "Pune");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(updateProfile).toHaveBeenCalledWith(expect.objectContaining({ city: "Pune", name: "Aarav Sharma" }));
    expect(await screen.findByText("Profile saved")).toBeInTheDocument();
    expect(vibrate).toHaveBeenCalledWith([...HAPTICS.success]);
  });

  it("shows the server's message when saving fails", async () => {
    updateProfile.mockResolvedValue({ ok: false, message: "Something went wrong." });
    render(<ProfileScreen />);
    await userEvent.type(screen.getByLabelText("PIN code (optional)"), "1");
    await userEvent.clear(screen.getByLabelText("PIN code (optional)"));
    await userEvent.type(screen.getByLabelText("PIN code (optional)"), "560001");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Something went wrong.")).toBeInTheDocument();
    expect(vibrate).toHaveBeenCalledWith([...HAPTICS.error]);
  });
});

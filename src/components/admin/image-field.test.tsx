import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeAll, describe, expect, it, vi } from "vitest";

import type { AdminActionResult } from "@/actions/admin/result";
import type { UploadedImage } from "@/types/admin";

import { ImageField } from "./image-field";

vi.mock("@/actions/admin/uploads.actions", () => ({ uploadImageAction: vi.fn() }));

beforeAll(() => {
  URL.createObjectURL = vi.fn(() => "blob:thumb");
  URL.revokeObjectURL = vi.fn();
});

const stored: UploadedImage = { url: "https://storage.googleapis.com/b/logo.png", name: "logo.png", contentType: "image/png", size: 100 };

function Harness({ upload, initial = "" }: { upload: (form: FormData) => Promise<AdminActionResult<UploadedImage>>; initial?: string }) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <ImageField id="pic" label="Logo" value={value} onChange={setValue} upload={upload} />
      <output data-testid="value">{value}</output>
    </>
  );
}

const fileInput = () => document.querySelector("input[type=file]") as HTMLInputElement;

describe("ImageField upload", () => {
  it("shows a message instead of crashing when the upload request itself fails (firewall, network)", async () => {
    const upload = vi.fn(async (_form: FormData): Promise<AdminActionResult<UploadedImage>> => {
      throw new Error("An unexpected response was received from the server.");
    });
    render(<Harness upload={upload} />);
    await userEvent.upload(fileInput(), new File(["x"], "logo.png", { type: "image/png" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("The upload didn't go through");
    expect(screen.getByTestId("value")).toHaveTextContent("");
  });

  it("uploads a picture, shows its thumbnail and stores the returned URL", async () => {
    const upload = vi.fn(async (_form: FormData) => ({ ok: true as const, data: stored }));
    render(<Harness upload={upload} />);
    await userEvent.upload(fileInput(), new File(["x"], "logo.png", { type: "image/png" }));
    await waitFor(() => expect(screen.getByTestId("value")).toHaveTextContent(stored.url));
    const form = upload.mock.calls[0]?.[0];
    expect((form?.get("file") as File).name).toBe("logo.png");
    expect(screen.getByAltText("Logo thumbnail")).toHaveAttribute("src", "blob:thumb");
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });

  it("shows a progress bar while the upload is running", async () => {
    let finish: (r: AdminActionResult<UploadedImage>) => void = () => undefined;
    const upload = vi.fn(() => new Promise<AdminActionResult<UploadedImage>>((resolve) => (finish = resolve)));
    render(<Harness upload={upload} />);
    await userEvent.upload(fileInput(), new File(["x"], "logo.png", { type: "image/png" }));
    expect(await screen.findByRole("progressbar", { name: "Uploading" })).toBeInTheDocument();
    await act(async () => finish({ ok: true, data: stored }));
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });

  it("rejects the wrong type and oversize files without calling the server", async () => {
    const upload = vi.fn();
    render(<Harness upload={upload} />);
    fireEvent.change(fileInput(), { target: { files: [new File(["x"], "a.gif", { type: "image/gif" })] } });
    expect(await screen.findByRole("alert")).toHaveTextContent(/PNG, JPG, WebP, SVG/);
    const big = new File(["x"], "big.png", { type: "image/png" });
    Object.defineProperty(big, "size", { value: 6 * 1024 * 1024 });
    fireEvent.change(fileInput(), { target: { files: [big] } });
    expect(await screen.findByRole("alert")).toHaveTextContent("over 5 MB");
    expect(upload).not.toHaveBeenCalled();
  });

  it("accepts a dropped file", async () => {
    const upload = vi.fn(async () => ({ ok: true as const, data: stored }));
    render(<Harness upload={upload} />);
    const zone = screen.getByText(/Drop a picture here/).closest("div") as HTMLElement;
    fireEvent.drop(zone, { dataTransfer: { files: [new File(["x"], "logo.png", { type: "image/png" })] } });
    await waitFor(() => expect(upload).toHaveBeenCalled());
  });

  it("shows the server's reason when the upload fails and keeps the old value", async () => {
    const upload = vi.fn(async () => ({ ok: false as const, error: { code: "REQUEST_FAILED", message: "Storage is unavailable." } }));
    render(<Harness upload={upload} initial="https://x.com/old.png" />);
    await userEvent.click(screen.getByRole("tab", { name: "Upload" }));
    await userEvent.upload(fileInput(), new File(["x"], "logo.png", { type: "image/png" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Storage is unavailable.");
    expect(screen.getByTestId("value")).toHaveTextContent("https://x.com/old.png");
  });
});

describe("ImageField paste link", () => {
  it("offers both Upload and Paste link, and opens on the link when a picture is already set", () => {
    const { unmount } = render(<Harness upload={vi.fn()} />);
    expect(screen.getByRole("tab", { name: "Upload" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Paste link" })).toBeInTheDocument();
    unmount();
    render(<Harness upload={vi.fn()} initial="https://x.com/a.png" />);
    expect(screen.getByRole("tab", { name: "Paste link" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("textbox")).toHaveValue("https://x.com/a.png");
  });

  const toLink = () => userEvent.click(screen.getByRole("tab", { name: "Paste link" }));

  it("validates https, previews the picture and stores only a valid link", async () => {
    render(<Harness upload={vi.fn()} />);
    await toLink();
    const box = screen.getByRole("textbox");
    await userEvent.type(box, "http://x.com/a.png");
    expect(screen.getByRole("alert")).toHaveTextContent(/https/);
    expect(screen.getByTestId("value")).toBeEmptyDOMElement();
    await userEvent.clear(box);
    await userEvent.type(box, "https://x.com/a.png");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByTestId("value")).toHaveTextContent("https://x.com/a.png");
    expect(screen.getByAltText("Logo thumbnail")).toHaveAttribute("src", "https://x.com/a.png");
  });

  it("shows an error when the link does not load as a picture", async () => {
    render(<Harness upload={vi.fn()} />);
    await toLink();
    await userEvent.type(screen.getByRole("textbox"), "https://x.com/missing.png");
    fireEvent.error(screen.getByAltText("Logo thumbnail"));
    expect(await screen.findByRole("alert")).toHaveTextContent(/didn't load as a picture/);
  });

  it("removes the picture", async () => {
    render(<Harness upload={vi.fn()} initial="https://x.com/a.png" />);
    await toLink();
    await userEvent.click(screen.getByRole("button", { name: "Remove" }));
    expect(screen.getByTestId("value")).toBeEmptyDOMElement();
  });
});

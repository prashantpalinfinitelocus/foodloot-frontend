import { describe, expect, it } from "vitest";

import { uploadErrorMessage } from "./upload-error";

describe("uploadErrorMessage", () => {
  it("turns a damaged Excel file's technical error into what to do (B6-01)", () => {
    expect(uploadErrorMessage("the Excel file could not be read: zip: not a valid zip file", "broken.xlsx")).toBe(
      "This Excel file can't be opened. Save it again and re-upload.",
    );
    expect(uploadErrorMessage("zip: not a valid zip file")).toBe("This Excel file can't be opened. Save it again and re-upload.");
  });

  it("names the file kind from the file name for CSV and JSON", () => {
    expect(uploadErrorMessage('parse error on line 3, column 4: bare " in non-quoted field', "v.csv")).toBe(
      "This CSV file can't be opened. Save it again and re-upload.",
    );
    expect(uploadErrorMessage("invalid character '}' looking for beginning of value", "v.json")).toBe(
      "This JSON file can't be opened. Save it again and re-upload.",
    );
  });

  it("keeps other messages, starting with a capital letter", () => {
    expect(uploadErrorMessage("a file can hold at most 50,000 rows")).toBe("A file can hold at most 50,000 rows");
    expect(uploadErrorMessage("Use a CSV, Excel or JSON file.")).toBe("Use a CSV, Excel or JSON file.");
  });
});

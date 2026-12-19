import { describe, expect, it } from "vitest";

import {
  CODE_LENGTH,
  isValidEmail,
  isValidMobile,
  isValidName,
  isValidOtp,
  isValidPinCode,
  NAME_INVALID,
  normalizeMobileInput,
  onlyDigits,
  profileErrors,
  sanitizeCode,
} from "./validation";

describe("validation", () => {
  it("accepts 10-digit Indian mobiles starting 6–9", () => {
    expect(onlyDigits("+91 98765-43210")).toBe("919876543210");
    expect(isValidMobile("9876543210")).toBe(true);
    expect(isValidMobile("5876543210")).toBe(false);
    expect(isValidMobile("987654321")).toBe(false);
  });

  it("drops the +91 / 91 country code and a leading 0 from a typed, pasted or autofilled mobile (B1-01)", () => {
    expect(normalizeMobileInput("+91 95804 56194")).toBe("9580456194");
    expect(normalizeMobileInput("+919580456194")).toBe("9580456194");
    expect(normalizeMobileInput("919580456194")).toBe("9580456194");
    expect(normalizeMobileInput("09580456194")).toBe("9580456194");
    expect(normalizeMobileInput("+91 0 95804 56194")).toBe("9580456194");
    expect(normalizeMobileInput(" 9580456194 ")).toBe("9580456194");
    // A real number that starts with 91 is kept while it has 10 digits or fewer.
    expect(normalizeMobileInput("9198765432")).toBe("9198765432");
    expect(normalizeMobileInput("91")).toBe("91");
  });

  it("ends on the right number when +91 is typed one key at a time", () => {
    let field = "";
    for (const key of "+919580456194") field = normalizeMobileInput(field + key);
    expect(field).toBe("9580456194");
  });

  it("checks OTPs, emails and PIN codes", () => {
    expect(isValidOtp("123456")).toBe(true);
    expect(isValidOtp("12345a")).toBe(false);
    expect(isValidEmail("a@b.in")).toBe(true);
    expect(isValidEmail("a@b")).toBe(false);
    expect(isValidPinCode("560001")).toBe(true);
    expect(isValidPinCode("060001")).toBe(false);
  });

  it("requires a name; email and PIN code only when given", () => {
    expect(profileErrors({ name: " " })).toEqual({ name: "Please enter your name." });
    expect(profileErrors({ name: "Asha", email: "nope", pinCode: "12" })).toEqual({
      email: "Enter a valid email address.",
      pinCode: "Enter a 6-digit PIN code.",
    });
    expect(profileErrors({ name: "Asha", email: "", pinCode: "" })).toEqual({});
  });
});

describe("name and code input rules", () => {
  it("accepts letters, spaces and . ' -", () => {
    for (const name of ["Asha", "Mary-Anne O'Neil", "Dr. R. Rao", "श्रेया शर्मा", "José"]) expect(isValidName(name)).toBe(true);
  });

  it("rejects digits, symbols and markup", () => {
    for (const name of ["Asha123", "<script>", "A@B", "1Asha", "-Asha", "Asha_"]) expect(isValidName(name)).toBe(false);
    expect(profileErrors({ name: "Asha1" })).toEqual({ name: NAME_INVALID });
  });

  it("keeps only upper-case letters and digits, at most 10, from typed or pasted text", () => {
    expect(sanitizeCode("<script>alert(1)</script>")).toBe("SCRIPTALER");
    expect(sanitizeCode("ab12-cd34 ef!")).toBe("AB12CD34EF");
    expect(sanitizeCode("7kq29xlma4zzz")).toHaveLength(CODE_LENGTH);
  });
});

/** Errors the backend sends when it can't open a voucher file at all (Go's zip/csv/json reader messages). */
const UNREADABLE = /could not be read|cannot be read|can't be read|not a valid zip|zip:|unexpected EOF|invalid character|parse error|bare " in non-quoted field/i;

function fileKind(fileName: string): string {
  const extension = fileName.split(".").pop()?.toLowerCase();
  if (extension === "xlsx" || extension === "xls") return "Excel";
  if (extension === "json") return "JSON";
  if (extension === "csv") return "CSV";
  return "";
}

/**
 * The upload error an admin sees, in plain words. A file the backend can't open reports its reader's internals
 * ("the Excel file could not be read: zip: not a valid zip file"), so that becomes what to do about it (QA B6-01);
 * any other message is kept, starting with a capital letter.
 */
export function uploadErrorMessage(message: string, fileName = ""): string {
  const text = message.trim();
  if (UNREADABLE.test(text)) {
    const kind = fileKind(fileName) || (/excel|zip/i.test(text) ? "Excel" : "");
    return `This ${kind ? `${kind} ` : ""}file can't be opened. Save it again and re-upload.`;
  }
  return text.charAt(0).toUpperCase() + text.slice(1);
}

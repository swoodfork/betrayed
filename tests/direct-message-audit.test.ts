import { describe, expect, it } from "vitest";

import {
  directMessageAuditText,
  directMessageFailureAuditText,
} from "../src/direct-message-audit.js";

describe("direct-message auditing", () => {
  it("uses one summary line when a DM has no controls", () => {
    expect(
      directMessageAuditText(
        "123456789012345678",
        "Signup request not approved",
      ),
    ).toBe(
      "DM → <@123456789012345678> — Signup request not approved",
    );
  });

  it("adds one non-interactive line for unique button choices", () => {
    expect(
      directMessageAuditText(
        "123456789012345678",
        "Raid attendance confirmation",
        [
          "I will be at raid",
          "Tentative",
          "I cannot attend",
          "Tentative",
        ],
      ),
    ).toBe(
      [
        "DM → <@123456789012345678> — Raid attendance confirmation",
        "Choices: I will be at raid | Tentative | I cannot attend",
      ].join("\n"),
    );
  });

  it("summarizes a failed delivery without copying DM contents", () => {
    const error = Object.assign(
      new Error("Cannot send messages to this user\nwith extra whitespace"),
      { code: 50278, status: 403 },
    );

    expect(
      directMessageFailureAuditText(
        "123456789012345678",
        "Raid attendance confirmation",
        error,
      ),
    ).toBe(
      [
        "DM FAILED → <@123456789012345678> — Raid attendance confirmation",
        "Error: Discord code 50278 | HTTP 403",
        "Reason: Cannot send messages to this user with extra whitespace",
      ].join("\n"),
    );
  });
});

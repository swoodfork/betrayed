import { readFile } from "node:fs/promises";
import path from "node:path";

import { parse } from "yaml";
import { describe, expect, it } from "vitest";

import { desiredStateSchema } from "../src/planning/schema.js";

describe("raid roster desired state", () => {
  it("allows Officers to manage lower-ranked team roles", async () => {
    const file = await readFile(
      path.resolve("config/test-desired-state.yaml"),
      "utf8",
    );
    const desired = desiredStateSchema.parse(parse(file));
    const officer = desired.roles.find(
      ({ key }) => key === "raid-coordinator",
    );

    expect(officer?.permissions).toContain("ManageRoles");
  });

  it("renames the Josh team surfaces to Canada without changing stable keys", async () => {
    const file = await readFile(
      path.resolve("config/test-desired-state.yaml"),
      "utf8",
    );
    const desired = desiredStateSchema.parse(parse(file));
    const role = desired.roles.find(({ key }) => key === "josh-20-team");
    const teamCategory = desired.categories.find(
      ({ key }) => key === "warcraft-20-teams",
    );
    const channel = teamCategory?.channels.find(
      ({ key }) => key === "josh-20-team-chat",
    );

    expect(role).toMatchObject({
      key: "josh-20-team",
      name: "Canada 20 Team",
      aliases: ["Josh 20 Team"],
    });
    expect(channel).toMatchObject({
      key: "josh-20-team-chat",
      name: "🗡️canada-20-team",
      aliases: ["🗡️josh-20-team", "🔒josh-20-team"],
    });
  });

  it("keeps storage hidden and coordinator Forums read-only for staff", async () => {
    const file = await readFile(
      path.resolve("config/test-desired-state.yaml"),
      "utf8",
    );
    const desired = desiredStateSchema.parse(parse(file));
    const profile = desired.permissionProfiles.find(
      ({ key }) => key === "raid-management-readonly",
    );
    const rosterProfile = desired.permissionProfiles.find(
      ({ key }) => key === "raid-roster-commands",
    );
    const coordinator = profile?.overwrites?.find(
      ({ roleKey }) => roleKey === "raid-coordinator",
    );
    const rosterCoordinator = rosterProfile?.overwrites?.find(
      ({ roleKey }) => roleKey === "raid-coordinator",
    );
    const zors = profile?.overwrites?.find(
      ({ roleKey }) => roleKey === "zors-bot",
    );
    const officerCategory = desired.categories.find(
      ({ key }) => key === "staff",
    );
    const coordinatorCategory = desired.categories.find(
      ({ key }) => key === "raid-coordinator",
    );

    expect(coordinator).toMatchObject({
      allow: expect.arrayContaining([
        "ViewChannel",
        "ReadMessageHistory",
        "UseApplicationCommands",
      ]),
      deny: expect.arrayContaining([
        "SendMessages",
        "SendMessagesInThreads",
        "CreatePublicThreads",
        "ManageThreads",
      ]),
    });
    expect(zors?.allow).toEqual(
      expect.arrayContaining([
        "SendMessages",
        "SendMessagesInThreads",
        "CreatePublicThreads",
        "ManageThreads",
      ]),
    );
    expect(rosterCoordinator).toMatchObject({
      allow: expect.arrayContaining([
        "ViewChannel",
        "SendMessagesInThreads",
        "ReadMessageHistory",
        "UseApplicationCommands",
      ]),
      deny: expect.arrayContaining([
        "SendMessages",
        "CreatePublicThreads",
        "ManageThreads",
      ]),
    });
    expect(rosterCoordinator?.deny).not.toContain("SendMessagesInThreads");
    expect(officerCategory?.channels).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          key: "bot-message-log",
          permissionProfile: "staff-private",
          positionAfter: "zors-command-log",
        }),
        expect.objectContaining({
          key: "zors-raid-control",
          permissionProfile: "raid-control-readonly",
          positionAfter: "bot-message-log",
        }),
      ]),
    );
    expect(coordinatorCategory?.channels).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          key: "raider-responses",
          permissionProfile: "raid-management-readonly",
          positionAfter: "roster-archives",
        }),
        expect.objectContaining({
          key: "raid-rosters",
          permissionProfile: "raid-roster-commands",
          positionAfter: "coordinator-chat",
        }),
        expect.objectContaining({
          key: "signup-requests",
          positionAfter: "raider-responses",
        }),
        expect.objectContaining({
          key: "roster-archives",
          positionAfter: "raid-rosters",
        }),
      ]),
    );
  });

  it("makes standard team channels publicly readable but not publicly writable", async () => {
    const file = await readFile(
      path.resolve("config/test-desired-state.yaml"),
      "utf8",
    );
    const desired = desiredStateSchema.parse(parse(file));
    const teamProfileKeys = [
      "zors-40-private",
      "tenshock-40-private",
      "herc-40-private",
      "zors-20-private",
      "josh-20-private",
      "tenshock-20-private",
      "qzark-20-private",
      "herc-20-private",
      "carons-choir-20-private",
    ];
    const readOnlyProfileKeys = teamProfileKeys.filter(
      (key) => key !== "carons-choir-20-private",
    );
    const teamSection = desired.permissionProfiles.find(
      ({ key }) => key === "team-section-private",
    );

    expect(
      teamSection?.overwrites.find(({ roleKey }) => roleKey === "everyone"),
    ).toEqual({
      roleKey: "everyone",
      allow: ["ViewChannel", "ReadMessageHistory"],
      deny: ["SendMessages"],
    });
    expect(
      teamSection?.overwrites.find(
        ({ roleKey }) => roleKey === "raid-coordinator",
      ),
    ).toEqual({
      roleKey: "raid-coordinator",
      allow: ["ViewChannel"],
      deny: [],
    });
    for (const profileKey of teamProfileKeys) {
      const profile = desired.permissionProfiles.find(
        ({ key }) => key === profileKey,
      );
      expect(
        profile?.overwrites.find(
          ({ roleKey }) => roleKey === "raid-coordinator",
        ),
      ).toEqual({
        roleKey: "raid-coordinator",
        allow: ["ViewChannel", "ReadMessageHistory"],
        deny: [],
      });
    }
    for (const profileKey of readOnlyProfileKeys) {
      const profile = desired.permissionProfiles.find(
        ({ key }) => key === profileKey,
      );
      expect(
        profile?.overwrites.find(({ roleKey }) => roleKey === "everyone"),
      ).toEqual({
        roleKey: "everyone",
        allow: ["ViewChannel", "ReadMessageHistory"],
        deny: ["SendMessages"],
      });
    }
  });

  it("gives an installed Raid-Helper visibility only into team surfaces", async () => {
    const file = await readFile(
      path.resolve("config/test-desired-state.yaml"),
      "utf8",
    );
    const desired = desiredStateSchema.parse(parse(file));
    const teamProfileKeys = [
      "team-section-private",
      "zors-40-private",
      "tenshock-40-private",
      "herc-40-private",
      "zors-20-private",
      "josh-20-private",
      "tenshock-20-private",
      "qzark-20-private",
      "herc-20-private",
      "carons-choir-20-private",
    ];
    const raidHelper = desired.roles.find(
      ({ key }) => key === "raid-helper",
    );
    const profilesWithRaidHelper = desired.permissionProfiles
      .filter((profile) =>
        profile.overwrites.some(
          ({ roleKey }) => roleKey === "raid-helper",
        ),
      )
      .map(({ key }) => key);

    expect(raidHelper).toMatchObject({
      createIfMissing: false,
      optionalIfMissing: true,
      permissions: [],
    });
    expect(profilesWithRaidHelper.sort()).toEqual(teamProfileKeys.sort());
    for (const profileKey of teamProfileKeys) {
      const profile = desired.permissionProfiles.find(
        ({ key }) => key === profileKey,
      );
      expect(
        profile?.overwrites.find(
          ({ roleKey }) => roleKey === "raid-helper",
        ),
      ).toEqual({
        roleKey: "raid-helper",
        allow: ["ViewChannel"],
        deny: [],
      });
    }
  });

  it("defines Caron's Choir as a selectable private 20-player team", async () => {
    const file = await readFile(
      path.resolve("config/test-desired-state.yaml"),
      "utf8",
    );
    const desired = desiredStateSchema.parse(parse(file));
    const role = desired.roles.find(
      ({ key }) => key === "carons-choir-20-team",
    );
    const profile = desired.permissionProfiles.find(
      ({ key }) => key === "carons-choir-20-private",
    );
    const category = desired.categories.find(
      ({ key }) => key === "warcraft-20-teams",
    );
    const channel = category?.channels.find(
      ({ key }) => key === "carons-choir-20-team-chat",
    );

    expect(role).toMatchObject({
      name: "Caron's Choir 20 Team",
      createIfMissing: true,
      mentionable: true,
    });
    expect(profile?.overwrites).toEqual(
      expect.arrayContaining([
        {
          roleKey: "everyone",
          allow: ["ViewChannel", "SendMessages", "ReadMessageHistory"],
          deny: [],
        },
        {
          roleKey: "carons-choir-20-team",
          allow: ["ViewChannel", "SendMessages", "ReadMessageHistory"],
          deny: [],
        },
      ]),
    );
    expect(channel).toMatchObject({
      name: "🗡️carons-choir-20-team",
      permissionProfile: "carons-choir-20-private",
    });
  });
});

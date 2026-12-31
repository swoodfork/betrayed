import type {
  Guild,
  Message,
  MessageCreateOptions,
  MessagePayload,
  User,
} from "discord.js";

export type DirectMessageType =
  | "New-member welcome"
  | "Zors profile introduction"
  | "Roster assignment"
  | "Roster assignment update"
  | "Roster removal"
  | "Raid attendance confirmation"
  | "Raid team announcement"
  | "Signup request not approved";

export function directMessageAuditText(
  recipientId: string,
  messageType: DirectMessageType,
  buttonChoices: readonly string[] = [],
): string {
  const lines = [`DM → <@${recipientId}> — ${messageType}`];
  const choices = [...new Set(buttonChoices.map((choice) => choice.trim()))]
    .filter(Boolean)
    .map((choice) => choice.replaceAll("|", "¦"));
  if (choices.length > 0) {
    lines.push(`Choices: ${choices.join(" | ")}`);
  }
  return lines.join("\n");
}

function errorProperty(error: unknown, property: string): unknown {
  return typeof error === "object" && error !== null && property in error
    ? Reflect.get(error, property)
    : undefined;
}

export function directMessageFailureAuditText(
  recipientId: string,
  messageType: DirectMessageType,
  error: unknown,
): string {
  const code = errorProperty(error, "code");
  const status = errorProperty(error, "status");
  const message =
    error instanceof Error
      ? error.message
      : String(errorProperty(error, "message") ?? "Unknown delivery error");
  const details = [
    code === undefined ? null : `Discord code ${String(code)}`,
    status === undefined ? null : `HTTP ${String(status)}`,
  ].filter((value): value is string => value !== null);
  const reason = message.replace(/\s+/g, " ").trim().slice(0, 500);
  return [
    `DM FAILED → <@${recipientId}> — ${messageType}`,
    `Error: ${details.length > 0 ? details.join(" | ") : "unknown"}`,
    `Reason: ${reason || "Unknown delivery error"}`,
  ].join("\n");
}

async function writeDirectMessageAudit(
  guild: Guild,
  logChannelId: string,
  recipientId: string,
  messageType: DirectMessageType,
  content: string,
): Promise<void> {
  try {
    const channel = await guild.channels.fetch(logChannelId);
    if (!channel?.isTextBased() || !channel.isSendable()) {
      throw new Error(
        `Direct-message log channel ${logChannelId} is unavailable.`,
      );
    }
    await channel.send({
      content,
      allowedMentions: { parse: [] },
    });
  } catch (error) {
    console.error(
      `Could not audit ${messageType} DM to ${recipientId}.`,
      error,
    );
  }
}

export async function sendLoggedDirectMessage(
  guild: Guild,
  logChannelId: string,
  recipient: User,
  messageType: DirectMessageType,
  payload: string | MessagePayload | MessageCreateOptions,
  buttonChoices: readonly string[] = [],
): Promise<Message> {
  let message: Message;
  try {
    message = await recipient.send(payload);
  } catch (error) {
    await writeDirectMessageAudit(
      guild,
      logChannelId,
      recipient.id,
      messageType,
      directMessageFailureAuditText(recipient.id, messageType, error),
    );
    throw error;
  }
  await writeDirectMessageAudit(
    guild,
    logChannelId,
    recipient.id,
    messageType,
    directMessageAuditText(
        recipient.id,
        messageType,
        buttonChoices,
    ),
  );
  return message;
}

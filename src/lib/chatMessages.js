// Pure helpers for the live community chat: no React, no network.

/** The list with new or repeated messages merged in: one entry per id, oldest first. */
export function mergeMessages(current, incoming) {
  const byId = new Map(current.map((m) => [m.id, m]));
  for (const message of incoming) byId.set(message.id, message);
  return [...byId.values()].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
}

/** Without the messages whose time is up (the server stops returning them at the same moment). */
export function dropExpired(messages, now = Date.now()) {
  const live = messages.filter((m) => !m.expires_at || new Date(m.expires_at).getTime() > now);
  return live.length === messages.length ? messages : live;
}

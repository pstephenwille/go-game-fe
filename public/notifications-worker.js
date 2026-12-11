const MESSAGES = {
  "your-turn": "It's your turn",
  "game-ended": "Your Game has ended",
};

function gamePath(gameId) {
  return `/games/${gameId}`;
}

async function findTabsWith(gameId) {
  const tabs = await self.clients.matchAll({
    type: "window",
    includeUncontrolled: true,
  });
  return tabs.filter(({ url }) => new URL(url).pathname === gamePath(gameId));
}

async function notifyPlayer({ gameId, reason }) {
  const tabs = await findTabsWith(gameId);
  const isInView = tabs.some((tab) => tab.visibilityState === "visible");
  if (isInView) return;
  await self.registration.showNotification(MESSAGES[reason], {
    tag: gameId,
    renotify: true,
    data: { gameId },
  });
}

async function openGame(gameId) {
  const [tab] = await findTabsWith(gameId);
  await (tab ? tab.focus() : self.clients.openWindow(gamePath(gameId)));
}

self.addEventListener("push", (event) => {
  event.waitUntil(notifyPlayer(event.data.json()));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(openGame(event.notification.data.gameId));
});

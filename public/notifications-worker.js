const UNNAMED_OPPONENT = "Your friend";

function describeNotification({ reason, opponentPlayerName }) {
  if (!reason) return "Something happened in your Game";
  const opponent = opponentPlayerName ?? UNNAMED_OPPONENT;
  const againstOpponent = opponentPlayerName
    ? ` against ${opponentPlayerName}`
    : "";
  const messages = {
    "your-turn": `It's your turn${againstOpponent}`,
    "game-ended": `Your Game${againstOpponent} has ended`,
    "rematch-offered": `${opponent} offers you a Rematch`,
    "rematch-accepted": `${opponent} accepted your Rematch`,
    "rematch-declined": `${opponent} declined your Rematch`,
  };
  return messages[reason];
}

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

async function notifyPlayer(notification) {
  const { gameId, newGameId } = notification;
  const gameToOpen = newGameId ?? gameId;
  await self.registration.showNotification(describeNotification(notification), {
    tag: gameId,
    renotify: true,
    data: { gameId: gameToOpen },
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

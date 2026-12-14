const topics = {
  overview: ['Welcome to Tile & Tally', 'Tap <strong>New game</strong>, name your session, and choose 2–6 players. Use <strong>+ Add</strong> if someone needs a seat. Play the tiles and let the app do the math.', 'Scores stay in this browser in device mode. Use <strong>Export backup</strong> for a copy or <strong>Sign in / sync</strong> to use a shared scorebook.'],
  sessions: ['Find your game', 'Open a session to see its scorecard. Use the filter to show games in progress or completed games. Ready for another match? Tap <strong>New game</strong>.'],
  scorecard: ['Keeping Score', 'Tap <strong>Add round</strong> to score, or tap a round number to edit it. The highest session total wins, and tied leaders share the win. <strong>Finish session</strong> counts the game toward lifetime stats. Use <strong>Reopen session</strong> to play more rounds.', 'Use <strong>Players &amp; turn order</strong> to set the order. Pick the <strong>Current player</strong> and tap <strong>Start</strong> on the timer. <strong>Next turn</strong> advances the player and starts a fresh countdown.'],
  players: ['Save a seat', 'Use <strong>Add player</strong> to create a reusable profile. Switch between <strong>Table</strong> and <strong>Cards</strong>, or tap a table heading to sort. Deleting a profile hides it from the player directory and keeps its past scores.'],
  stats: ['See who has bragging rights', 'Only completed games count. Rating adds five zero-point games to the calculation so a single result has less influence. Players without a completed game are unranked. Tap a column heading to sort by wins, points, or another stat. Tap again to reverse the order.'],
  newGame: ['Set up your game', 'Give the session a name and check 2–6 players. Use <strong>+ Add</strong> for a new player, then tap <strong>Start game</strong>.'],
  roster: ['Set the playing order', 'Use the arrows to move players up or down. Uncheck <strong>Playing</strong> when someone leaves early. Their past points stay on the scorecard. Keep 2–6 players checked and tap <strong>Save players &amp; order</strong>.'],
  rename: ['Rename the session', 'Enter a new session name and tap <strong>Save name</strong>.'],
  sharing: ['Bring the scorebook along', 'Use <strong>Sign in / sync</strong> to sign in by email or text. Then open, create, or join a shared scorebook. If you already use email, sign in that way first and link your phone from <strong>Scorebooks &amp; sharing</strong>.', 'Importing this device’s data replaces the selected shared scorebook. Use <strong>Export backup</strong> first if you want to keep a copy.'],
  invite: ['Invite your table', 'Open a game in a shared scorebook and tap <strong>Share QR</strong>. Friends can scan the QR code or open the copied link, sign in, and join. Share it privately since guests can view and edit the whole scorebook.', 'If you’re joining, open the invitation again if your sign-in link takes you to a different browser.'],
  phone: ['Sign in by text', 'Enter your phone number with its country code, then enter the six-digit code from the text message. If you already use email, sign in by email first and use <strong>Link phone for SMS sign-in</strong> to keep your scorebooks together.'],
};

const scoring = {
  normal: [
    'A player went out',
    'Pick who emptied their rack. For everyone else, add up the numbers on their tiles and enter jokers separately. Each joker is worth 30. Everyone else loses their rack points, and the player who went out gets them.',
    'Alex goes out. Bea has 12 points left. Cam has 8 points and a joker. The app scores <strong>Alex +50, Bea −12, Cam −38</strong>.',
  ],
  blocked: [
    'Pool empty — no one can play',
    'Enter everyone’s tile values and joker counts. The lowest rack wins. Take that rack’s value off each other rack to find how much each player loses. The winner gets those points.',
    'Racks worth 5, 12, and 20 score <strong>+22, −7, and −15</strong>. Tied for lowest? Use <strong>Manual scores / house rules</strong> and score it your table’s way.',
  ],
  manual: [
    'Manual scores / house rules',
    'Type each player’s final score, including any joker penalty your table uses. Use whole numbers: positive for points gained, negative for points lost, and zero for no change. The app adds them to the session totals as entered.',
    '<strong>Counting tiles when someone goes out?</strong> Count 1 point per numbered tile and 30 per joker. If Alex goes out, Bea has 2 numbered tiles and a joker, and Cam has 5 numbered tiles, enter <strong>Alex +37, Bea −32, Cam −5</strong>.',
    '<strong>Counting tiles when play is blocked?</strong> The lowest rack total wins. Each other player loses the difference from that total, and the winner gets those points. With rack totals of 1, 4, and 6 points, enter <strong>+8, −3, and −5</strong>.',
    '<strong>Winner gets 10?</strong> If that’s your house rule, enter <strong>10, 0, and 0</strong>. Manual scores can add up to any total.',
  ],
};

const scoringMethods = `<p><strong>Count the tiles left?</strong> Count 1 point per numbered tile and 30 per joker. Use <strong>Manual scores / house rules</strong> to enter the round scores yourself.</p>
  <p><strong>Add the tile values?</strong> Enter the numbered-tile totals and joker counts (30 points per joker). Pick the round ending and the app does the math. Those scores add up to zero. Edit the rack entries anytime to recalculate.</p>`;

function scoringHelp(mode) {
  const modes = Object.keys(scoring);
  const orderedModes = mode ? [mode, ...modes.filter(key => key !== mode)] : modes;
  return orderedModes.map(key => {
    const [title, ...paragraphs] = scoring[key];
    return `<details ${key === mode ? 'open' : ''}><summary>${title}</summary>${paragraphs.map(paragraph => `<p>${paragraph}</p>`).join('')}</details>`;
  }).join('');
}

export function showHelp(topic, mode) {
  const dialog = document.querySelector('#help-dialog');
  const [title, ...instructions] = topics[topic === 'round' ? 'scorecard' : topic];
  const content = topic === 'round'
    ? scoringMethods + scoringHelp(mode)
    : instructions.map(instruction => `<p>${instruction}</p>`).join('') + (topic === 'scorecard' ? scoringMethods + scoringHelp() : '');

  dialog.innerHTML = `<h2 id="help-title">${topic === 'round' ? 'Score a round' : title}</h2>
    ${content}
    <button type="button" class="secondary" autofocus>Got it</button>`;
  dialog.querySelector('button').onclick = () => dialog.close();
  dialog.showModal();
}

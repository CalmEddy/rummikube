const topics = {
  overview: ['Welcome to Tile & Tally', 'Tap <strong>New game</strong>, name your session, and choose 2–6 players. Use <strong>+ Add</strong> if someone needs a seat. Play the tiles and let the app do the math.', 'Scores stay in this browser in device mode. Use <strong>Export backup</strong> for a copy or <strong>Sign in / sync</strong> to use a shared scorebook.'],
  sessions: ['Find your game', 'Open a session to see its scorecard. Use the filter to show games in progress or completed games. Ready for another match? Tap <strong>New game</strong>.'],
  scorecard: ['Keep score and keep things moving', 'Tap <strong>Add round</strong> to score, or tap a round number to edit it. The highest session total wins, and tied leaders share the win. <strong>Finish session</strong> counts the game toward lifetime stats. Use <strong>Reopen session</strong> to play more rounds.', 'Use <strong>Players &amp; turn order</strong> to set the order. Pick the <strong>Current player</strong> and tap <strong>Start</strong> on the timer. <strong>Next turn</strong> advances the player and starts a fresh countdown.'],
  players: ['Save a seat', 'Use <strong>Add player</strong> to create a reusable profile. Switch between <strong>Table</strong> and <strong>Cards</strong>, or tap a table heading to sort. Deleting a profile hides it from the player directory and keeps its past scores.'],
  stats: ['See who has bragging rights', 'Lifetime stats come from completed sessions. Tap a column heading to sort by wins, points, or another stat. Tap again to reverse the order.'],
  newGame: ['Set up your game', 'Give the session a name and check 2–6 players. Use <strong>+ Add</strong> for a new player, then tap <strong>Start game</strong>.'],
  roster: ['Set the playing order', 'Use the arrows to move players up or down. Uncheck <strong>Playing</strong> when someone leaves early. Their past points stay on the scorecard. Keep 2–6 players checked and tap <strong>Save players &amp; order</strong>.'],
  rename: ['Rename the session', 'Enter a new session name and tap <strong>Save name</strong>.'],
  sharing: ['Bring the scorebook along', 'Use <strong>Sign in / sync</strong> to sign in by email or text. Then open, create, or join a shared scorebook. If you already use email, sign in that way first and link your phone from <strong>Scorebooks &amp; sharing</strong>.', 'Importing this device’s data replaces the selected shared scorebook. Use <strong>Export backup</strong> first if you want to keep a copy.'],
  invite: ['Invite your table', 'Open a game in a shared scorebook and tap <strong>Share QR</strong>. Friends can scan the QR code or open the copied link, sign in, and join. Share it privately since guests can view and edit the whole scorebook.', 'If you’re joining, open the invitation again if your sign-in link takes you to a different browser.'],
  phone: ['Sign in by text', 'Enter your phone number with its country code, then enter the six-digit code from the text message. If you already use email, sign in by email first and use <strong>Link phone for SMS sign-in</strong> to keep your scorebooks together.'],
};

const scoring = {
  normal: ['A player went out', 'Choose who emptied their rack. For each opponent, enter the sum of their numbered tiles and count jokers separately. Each joker adds 30 points to the rack. Opponents lose their rack values, and the winner gains the sum.', 'If Alex goes out, Bea has 12 in tiles, and Cam has 8 plus a joker, they score <strong>+50, −12, and −38</strong>.'],
  blocked: ['Pool empty — no one can play', 'Enter everyone’s numbered tile totals and joker counts. Each joker adds 30 points. The lowest rack wins. Each opponent loses the difference between their rack and the lowest rack, and the winner gains the sum of those differences.', 'Rack values of 5, 12, and 20 score <strong>+22, −7, and −15</strong>. If the lowest racks tie, settle it with your house rules and use manual scoring.'],
  manual: ['Manual scores / house rules', 'Enter each player’s final whole-number score, including any joker penalties your table uses. Enter positive numbers for gains, negative numbers for losses, and zero for no change. The app adds these scores to the session totals as entered.', 'If your table awards 10 points to the winner and zero to everyone else, enter <strong>10, 0, and 0</strong>.'],
};

const scoringMethods = `<p>Pick either scoring method for your table.</p>
  <p><strong>Count tiles.</strong> Each tile left on a rack counts as 1, including jokers. Choose <strong>Manual scores / house rules</strong> and enter the final signed scores. If Alex goes out and opponents have 3 and 5 tiles left, enter <strong>+8, −3, and −5</strong>. If play is blocked, each opponent loses the difference from the smallest count, and the player with the fewest tiles gains the sum.</p>
  <p><strong>Add tile values.</strong> Add the numbers printed on the remaining tiles and enter jokers separately (30 points each). Choose <strong>A player went out</strong> or <strong>Pool empty — no one can play</strong> and the app calculates the scores.</p>`;

function scoringHelp(mode) {
  const modes = Object.keys(scoring);
  const orderedModes = mode ? [mode, ...modes.filter(key => key !== mode)] : modes;
  return orderedModes.map(key => {
    const [title, rule, example] = scoring[key];
    return `<details ${key === mode ? 'open' : ''}><summary>${title}</summary><p>${rule}</p><p>${example}</p></details>`;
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

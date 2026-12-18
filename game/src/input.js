// Mouse and keyboard input, translated into controller actions.

export function bindPointer(root, actions) {
  root.addEventListener('click', (event) => {
    const node = event.target.closest('[data-action]');
    if (!node) return;
    const action = node.dataset.action;
    if (action === 'select-card') actions.selectCard(node.dataset.uid);
    else if (action === 'lane') actions.chooseLane(node.dataset.side, Number(node.dataset.lane));
    else if (action === 'face') actions.chooseFace(node.dataset.side);
    else if (action === 'end-turn') actions.endTurn();
    else if (action === 'start') actions.startDuel();
    else if (action === 'restart') actions.restart();
    else if (action === 'to-title') actions.toTitle();
    else if (action === 'difficulty') actions.setDifficulty(node.dataset.level);
    else if (action === 'help') actions.toggleHelp(true);
    else if (action === 'close-help') actions.toggleHelp(false);
    else if (action === 'mute') actions.toggleMute();
  });
}

export function bindKeyboard(actions) {
  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '7') actions.selectCardAt(Number(key) - 1);
    else if (key === 'q') actions.chooseLaneKey(0);
    else if (key === 'w') actions.chooseLaneKey(1);
    else if (key === 'e') actions.chooseLaneKey(2);
    else if (key === 'enter' || key === ' ') { event.preventDefault(); actions.confirmKey(); }
    else if (key === 'escape') actions.cancel();
    else if (key === 'h') actions.toggleHelp();
    else if (key === 'm') actions.toggleMute();
  });
}

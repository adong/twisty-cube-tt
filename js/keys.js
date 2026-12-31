/* The keys the ? panel shows (Kit.help). */
Kit.help.setup({
  title: window.TC_TITLE,
  cols: ['Player 1', 'Player 2'],
  keys: [
    ['turn the column up · down', 'W · S', '↑ · ↓'],
    ['turn the row left · right', 'A · D', '← · →'],
    ['hold it to move the yellow square', 'Space or F', 'Enter'],
    ['hold it to peek: back · underneath', 'Q · E', 'K · L'],
    ['call your brother (2 players: high five)', 'T', 'T'],
    ['pause · sound', 'P or Esc · M', 'P or Esc · M'],
    ['start screen: 1 player · 2 players · my cube', '1 · 2 · 3', '1 · 2 · 3'],
    ['my cube: pick a colour · flip', '1 – 6 · Space', ''],
    ['my cube: next turn · one turn back', '→ · ←', ''],
  ],
  note: 'Make every side of the cube one colour. The yellow square shows which column and row you turn. In 1 player both sets of keys work.',
  touch: 'Swipe the cube to turn it. Drag next to the cube to look around. Tap your brother for the next turn.',
});

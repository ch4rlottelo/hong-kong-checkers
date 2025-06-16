// test.js
import HKCheckers from "./hongkongcheckers.js";
import readline from "readline";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// Initialize game state
let state = {
  board: HKCheckers.get_initial_board(),
  current_player: 1,
  winner: null
};

/**
 * Display the board and game info in terminal.
 */
function display_state() {
  console.clear();
  console.log(`Current Player: ${state.current_player === 1 ? "⚪" : "🔴"}`);
  console.log(HKCheckers.to_string(state.board));
  if (state.winner) {
    console.log(`\n Player ${state.winner} wins!`);
    process.exit();
  }
}

/**
 * Prompt for input and execute one turn.
 */
function prompt_move() {
  display_state();
  rl.question("Enter move as 'from_row from_col to_row to_col': ", (answer) => {
    const [fr, fc, tr, tc] = answer.split(" ").map(Number);
    const from = [fr, fc];
    const to = [tr, tc];

    try {
      state = HKCheckers.play_turn(state, from, to);
    } catch (error) {
      console.log(`\n ${error.message}`);
    }

    prompt_move();
  });
}

prompt_move();

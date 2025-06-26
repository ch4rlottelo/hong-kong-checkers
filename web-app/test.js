import HKCheckers from "./hongkongcheckers.js";
import R from "./ramda.js";

const board = [
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 2, 0, 0, 0, 0],
    [0, 0, 0, 2, 0, 0, 0, 0, 0],
    [0, 0, 0, 2, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 2, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 1, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
];

const position = [6, 4];
const moves = HKCheckers.get_valid_moves(board, position);

console.log("Valid moves from", position, "→", moves);

// Visual board display (optional)
const show_board = function (board) {
    console.log("\nBoard:");
    let r = 0;
    while (r < board.length) {
        console.log(
            board[r]
                .map((cell) => (cell === 0 ? "⚫" : cell === 1 ? "🔴" : "⚪"))
                .join(" ")
        );
        r += 1;
    }
};

show_board(board);

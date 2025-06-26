import HKCheckers from "../hongkongcheckers.js";
import R from "../ramda.js";

const DISPLAY_MODE = "marbles";

const display_functions = {
    "json": JSON.stringify,
    "to_string": HKCheckers.to_string
};

const display_board = function (board) {
    try {
        return "\n" + display_functions[DISPLAY_MODE](board);
    } catch (ignore) {
        return "\n" + JSON.stringify(board);
    }
};

/**
 * Checks that a board contains only valid values (0, 1, 2).
 * Also verifies that all pieces are in the correct starting positions
 * for both players, and that no extra pieces are present.
 * @memberof HKCheckers.test
 * @function
 * @param {HKCheckers.Board} board - The board to validate.
 * @throws if the board contains invalid values or misplaced pieces.
 */
const throw_if_invalid_initial_board = function (board) {
    const get = (pos) => R.path(pos, board);
    const p1_positions = HKCheckers.starting_positions.player_1_start;
    const p2_positions = HKCheckers.starting_positions.player_2_start;

    // Board must be a 9x9 rectangular 2D array
    if (!Array.isArray(board) || board.length !== 9 || !Array.isArray(board[0]) || board[0].length !== 9) {
        throw new Error("The board is not a 9x9 2D array: " + HKCheckers.to_string(board));
    }
    const height = board[0].length;
    const rectangular = R.all((row) => row.length === height, board);
    if (!rectangular) {
        throw new Error("The board is not rectangular: " + HKCheckers.to_string(board));
    }

    // All values must be 0, 1, or 2
    const valid_tokens = [0, 1, 2];
    const contains_valid_tokens = R.pipe(
        R.flatten,
        R.all((slot) => valid_tokens.includes(slot))
    )(board);
    if (!contains_valid_tokens) {
        throw new Error("The board contains invalid tokens: " + HKCheckers.to_string(board));
    }

    // All player 1 start positions must contain 1
    const all_p1_correct = R.all((pos) => get(pos) === 1, p1_positions);
    if (!all_p1_correct) {
        throw new Error("One or more Player 1 pieces are not placed correctly: " + HKCheckers.to_string(board));
    }

    // All player 2 start positions must contain 2
    const all_p2_correct = R.all((pos) => get(pos) === 2, p2_positions);
    if (!all_p2_correct) {
        throw new Error("One or more Player 2 pieces are not placed correctly: " + HKCheckers.to_string(board));
    }

    // All other positions must be 0
    const all_others_empty = R.pipe(
        R.addIndex(R.all)( // get row index `r`
          (row, r) =>
            R.addIndex(R.all)( // get column index `c`
              (val, c) => {
                const is_starting_pos =
                  p1_positions.some((pos) => pos[0] === r && pos[1] === c) ||
                  p2_positions.some((pos) => pos[0] === r && pos[1] === c);
                return is_starting_pos || val === 0;
              }
            )(row)
        )
      )(board);

    if (!all_others_empty) {
        throw new Error("Non-starting positions must be empty (0): " + HKCheckers.to_string(board));
    }
};

describe("Initial Board Setup", function () {
    it("The initial board places all player 1 and 2 marbles correctly, and others are empty", function () {
        const board = HKCheckers.get_initial_board();
        throw_if_invalid_initial_board(board);
    });
});

/**
 * Throws if get_valid_moves does not return the expected positions.
 *
 * @memberof HKCheckers.test
 * @function
 * @param {HKCheckers.Board} board - The board to test.
 * @param {HKCheckers.Position} from - The starting position of the piece.
 * @param {HKCheckers.Position[]} expected - The exact positions that should be returned.
 * @throws If the result includes extra or missing moves.
 */
const throw_if_invalid_valid_moves = function (board, from, expected) {
    const result = HKCheckers.get_valid_moves(board, from);

    // A move is missing from the expected moves
    const missing = expected.filter(
        (pos) => !result.some((r) => R.equals(r, pos))
    );

    // A move is returned that is unexpected
    const unexpected = result.filter(
        (pos) => !expected.some((e) => R.equals(e, pos))
    );

    if (missing.length > 0 || unexpected.length > 0) {
        throw new Error(
            "Mismatch in valid moves from " + JSON.stringify(from) + ":\n" +
            "Missing: " + JSON.stringify(missing) + "\n" +
            "Unexpected: " + JSON.stringify(unexpected) + "\n" +
            HKCheckers.to_string(board)
        );
    }
};

describe("Valid Moves", function () {
    it("1. Simple step moves in all 6 directions", function () {
        const board = [
            [0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0],
            [0,0,0,0,1,0,0,0,0],
            [0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0]
        ];
        const expected = [[3, 4], [3, 5], [4, 5], [5, 4], [5, 3], [4, 3]];
        throw_if_invalid_valid_moves(board, [4, 4], expected);
    });

    it("2. Hops in multiple directions over adjacent marbles", function () {
        const board = [
            [0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0],
            [0,0,0,0,2,2,0,0,0],
            [0,0,0,2,1,1,0,0,0],
            [0,0,0,1,1,0,0,0,0],
            [0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0]
        ];
        const expected = [[2, 4], [6, 4], [4, 2], [4, 6], [6, 2], [2, 6]];
        throw_if_invalid_valid_moves(board, [4, 4], expected);
    });

    it("3. Chained hops of different lengths over both players' marbles and no hop after a step", function () {
        const board = [
            [0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0],
            [0,0,0,0,1,0,0,0,0],
            [0,0,0,0,0,0,0,0,0],
            [1,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0],
            [1,2,0,0,0,0,0,0,0]
        ];
        const expected = [[4, 0], [0, 8], [8, 2], [7,0], [7,1], [4,8]];
        throw_if_invalid_valid_moves(board, [8, 0], expected);
    });

    it("4. No hops if blocked before/after marble", function () {
        const board = [
            [0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0],
            [0,0,0,0,1,0,0,0,0],
            [0,0,0,0,2,0,0,0,0],
            [0,0,0,0,1,0,0,0,0],
            [0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0]
        ];
        const expected = [[3, 5], [4, 5], [5, 4], [5, 3], [4, 3]];
        throw_if_invalid_valid_moves(board, [4, 4], expected);
    });

    it("5. No out-of-bounds moves returned", function () {
        const board = [
            [0,0,0,0,0,0,0,0,0],
            [1,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0],
            [1,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0]
        ];
        const expected = [[0, 0], [0, 1], [1, 1], [2, 0]];
        throw_if_invalid_valid_moves(board, [1, 0], expected);
    });

    it("6. Does not allow hops over or back to the start position", function () {
        const board = [
            [0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,2,0,0,0],
            [0,0,0,1,2,0,0,0,0],
            [0,0,0,2,1,0,0,0,0],
            [0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0]
        ];
        const expected = [[2, 4], [4, 2], [2, 6], [5, 3], [3, 5], [5, 4], [4, 5]];
        throw_if_invalid_valid_moves(board, [4, 4], expected);
    });
});

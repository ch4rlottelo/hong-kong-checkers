import HKCheckers from "../hongkongcheckers.js";
import R from "../ramda.js";

const display_board = function (board) {
    try {
        return "\n" + HKCheckers.to_string(board);
    } catch {
        return "\n" + JSON.stringify(board);
    }
};

/**
 * Throws if get_inital_board generates an invalid starting board.
 *
 * @memberof HKCheckers.test
 * @function
 * @param {HKCheckers.Board} board - The board to validate.
 * @throws if the board contains invalid values or misplaced pieces.
 */
const throw_if_invalid_initial_board = function (board) {
    const get = (pos) => R.path(pos, board);
    const p1_positions = HKCheckers.starting_positions.player_1_start;
    const p2_positions = HKCheckers.starting_positions.player_2_start;

    // Check if board is a 9x9 2D array
    if (
        !Array.isArray(board) ||
        board.length !== 9 ||
        !Array.isArray(board[0]) ||
        board[0].length !== 9
    ) {
        throw new Error(
            "The board is not a 9x9 2D array: " + display_board(board)
        );
    }

    // Check if board only has valid tokens (0, 1, 2)
    const valid_tokens = [0, 1, 2];
    const contains_valid_tokens = R.pipe(
        R.flatten,
        R.all((slot) => valid_tokens.includes(slot))
    )(board);

    if (!contains_valid_tokens) {
        throw new Error(
            "The board contains invalid tokens: " + display_board(board)
        );
    }

    // Check if all starting positions are occupied by the correct player

    const all_p1_correct = R.all((pos) => get(pos) === 1, p1_positions);
    if (!all_p1_correct) {
        throw new Error(
            "One or more Player 1 pieces are not placed correctly: " +
            display_board(board)
        );
    }

    const all_p2_correct = R.all((pos) => get(pos) === 2, p2_positions);
    if (!all_p2_correct) {
        throw new Error(
            "One or more Player 2 pieces are not placed correctly: " +
            display_board(board)
        );
    }

    // Check if non start positions are empty (0)
    const all_others_empty = R.pipe(
        R.addIndex(R.all)(function (row, r) {
            return R.addIndex(R.all)(function (val, c) {
                var is_starting_pos = p1_positions.some(function (pos) {
                    return pos[0] === r && pos[1] === c;
                }) || p2_positions.some(function (pos) {
                    return pos[0] === r && pos[1] === c;
                });
                return is_starting_pos || val === 0;
            })(row);
        })
    )(board);

    if (!all_others_empty) {
        throw new Error(
            "Non-starting positions must be empty (0): " +
            display_board(board)
        );
    }
};

describe("Initial Board Setup", function () {
    it(`1. The initial board has player marbles in correct
    positions, and all others cells are empty`, function () {
        const board = HKCheckers.get_initial_board();
        throw_if_invalid_initial_board(board);
    });
});

/**
 * Throws if get_valid_moves does not return expected positions.
 *
 * @memberof HKCheckers.test
 * @function
 * @param {HKCheckers.Board} board - The board to test.
 * @param {HKCheckers.Position} from - The starting position of the piece.
 * @param {HKCheckers.Position[]} expected - The exact positions that
 * should be returned.
 * @throws If the result includes extra or missing moves.
 */
const throw_if_invalid_valid_moves = function (board, from, expected) {
    const result = HKCheckers.get_valid_moves(board, from);

    // Check if valid positions are missing from results
    const missing = expected.filter(
        (pos) => !result.some((r) => R.equals(r, pos))
    );

    // Check if unexpected positions are returned in results
    const unexpected = result.filter(
        (pos) => !expected.some((e) => R.equals(e, pos))
    );

    if (missing.length > 0 || unexpected.length > 0) {
        throw new Error(
            "Mismatch in valid moves from " + JSON.stringify(from) + ":\n" +
            "Missing: " + JSON.stringify(missing) + "\n" +
            "Unexpected: " + JSON.stringify(unexpected) + "\n" +
            display_board(board)
        );
    }
};

describe("All Valid Moves", function () {
    it("1. Returns step moves in all 6 directions", function () {
        const board = [
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 1, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0]
        ];
        const expected = [[3, 4], [3, 5], [4, 5], [5, 4], [5, 3], [4, 3]];
        throw_if_invalid_valid_moves(board, [4, 4], expected);
    });

    it("2. Returns hops in all 6 directions over marbles", function () {
        const board = [
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 2, 2, 0, 0, 0],
            [0, 0, 0, 2, 1, 1, 0, 0, 0],
            [0, 0, 0, 1, 1, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0]
        ];
        const expected = [[2, 4], [6, 4], [4, 2], [4, 6], [6, 2], [2, 6]];
        throw_if_invalid_valid_moves(board, [4, 4], expected);
    });

    it(`3. Returns chained hops of different lengths over both players' marbles
    and no hops after a step`, function () {
        const board = [
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 1, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [1, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [1, 2, 0, 0, 0, 0, 0, 0, 0]
        ];
        const expected = [[4, 0], [0, 8], [8, 2], [7, 0], [7, 1], [4, 8]];
        throw_if_invalid_valid_moves(board, [8, 0], expected);
    });

    it("4. Returns no hops if more than 1 marble in hop path", function () {
        const board = [
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 1, 0, 0, 0, 0],
            [0, 0, 0, 0, 2, 0, 0, 0, 0],
            [0, 0, 0, 0, 1, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0]
        ];
        const expected = [[3, 5], [4, 5], [5, 4], [5, 3], [4, 3]];
        throw_if_invalid_valid_moves(board, [4, 4], expected);
    });

    it("5. Returns no out-of-bounds moves", function () {
        const board = [
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [1, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [1, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0]
        ];
        const expected = [[0, 0], [0, 1], [1, 1], [2, 0]];
        throw_if_invalid_valid_moves(board, [1, 0], expected);
    });

    it("6. Returns no hops back to/over the start position", function () {
        const board = [
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 1, 0, 0, 0],
            [0, 0, 0, 1, 2, 0, 0, 0, 0],
            [0, 0, 0, 2, 1, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0]
        ];
        const expected = [
            [2, 4],
            [4, 2],
            [2, 6],
            [5, 3],
            [3, 5],
            [5, 4],
            [4, 5]
        ];
        throw_if_invalid_valid_moves(board, [4, 4], expected);
    });
});

/**
 * Throws if get_adjacent_in does not return expected positions.
 *
 * @memberof HKCheckers.test
 * @function
 * @param {HKCheckers.Board} board - The board to test
 * @param {HKCheckers.Position[]} valid - The full set of valid positions
 * @param {HKCheckers.Position} current - The current marble position
 * @param {boolean} first - Whether it's the first move
 * @param {HKCheckers.Position[]} expected - Expected filtered results
 * @param {HKCheckers.Position} [start] - Start position of marble
 * @throws If the result includes extra or missing moves or if result is not in
 * valid moves set found in get_valid_moves.
 */
const throw_if_invalid_adjacent_in = function (
    board,
    valid,
    current,
    first,
    expected,
    start
) {
    const result = HKCheckers.get_adjacent_in(
        board,
        valid,
        current,
        first,
        start
    );

    // Check if valid positions are missing from results
    const missing = expected.filter(
        (pos) => !result.some((r) => R.equals(r, pos))
    );

    // Check if unexpected positions are returned in results
    const unexpected = result.filter(
        (pos) => !expected.some((e) => R.equals(e, pos))
    );

    // Check if all results are in the valid moves set from get_valid_moves
    const not_in_valid = result.filter(
        (pos) => !valid.some((v) => R.equals(v, pos))
    );

    if (
        missing.length > 0 ||
        unexpected.length > 0 ||
        not_in_valid.length > 0
    ) {
        throw new Error(
            "Invalid adjacent_in output for " + JSON.stringify(current) +
            ":\n" +
            "Missing: " + JSON.stringify(missing) + "\n" +
            "Unexpected: " + JSON.stringify(unexpected) + "\n" +
            "Not in valid: " + JSON.stringify(not_in_valid) + "\n" +
            display_board(board)
        );
    }
};

describe("Adjacent Moves", function () {
    it(`1. Returns only hop moves if not the first move as steps cannot
    be chained`, function () {
        const board = [
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 2, 0, 0, 0, 0],
            [0, 0, 0, 0, 1, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0]
        ];
        const valid = HKCheckers.get_valid_moves(board, [4, 4]);
        const expected = [[2, 4]];
        throw_if_invalid_adjacent_in(board, valid, [4, 4], false, expected);
    });

    it(`2. On first move, returns all reachable positions, and no positions
    more than one hop away`, function () {

        const board = [
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 1, 0, 0],
            [0, 0, 0, 0, 2, 0, 0, 0, 0],
            [0, 0, 0, 0, 1, 0, 0, 0, 0],
            [0, 0, 0, 0, 2, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 1, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0]
        ];
        const valid = HKCheckers.get_valid_moves(board, [4, 4]);
        const expected = [
            [2, 4],
            [6, 4],
            [0, 8],
            [4, 3],
            [5, 3],
            [4, 5],
            [3, 5]
        ];
        throw_if_invalid_adjacent_in(
            board,
            valid,
            [4, 4],
            true,
            expected,
            [4, 4]
        );
    });
});

/**
 * Throws if play_turn does not correctly apply the move and update states.
 *
 * @memberof HKCheckers.test
 * @function
 * @param {HKCheckers.State} state - The current game state.
 * @param {HKCheckers.Position} from - The piece position to move.
 * @param {HKCheckers.Position} to - The destination.
 * @throws If the move is not correctly applied or state is incorrect.
 */
const throw_if_invalid_play_turn = function (state, from, to) {
    const {current_player} = state;
    const result = HKCheckers.play_turn(state, from, to);
    const new_board = result.board;

    // Check if the position the piece was moved from is now empty
    if (R.path(from, new_board) !== 0) {
        throw new Error(
            "'from' position should be empty after move:\n" +
            display_board(new_board)
        );
    }

    // Check if the position the piece was moved to now contains the piece
    if (R.path(to, new_board) !== current_player) {
        throw new Error(
            "'to' position should contain current player's piece:\n" +
            display_board(new_board)
        );
    }

    // Check if player turn has been updated correctly
    if (!result.winner) {
        const expected_next = HKCheckers.next_player(current_player);
        if (result.current_player !== expected_next) {
            throw new Error(
                "Player turn did not update correctly:\n" +
                display_board(new_board)
            );
        }
    }
};

describe("Play Turn", function () {
    it("1. Applies a step move correctly", function () {
        const board = [
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 1, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0]
        ];
        const state = {board, current_player: 1};
        throw_if_invalid_play_turn(state, [4, 4], [3, 4]);
    });

    it("2. Applies a hop move correctly", function () {
        const board = [
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 2, 0, 0, 0, 0],
            [0, 0, 0, 0, 1, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0]
        ];
        const state = {board, current_player: 1};
        throw_if_invalid_play_turn(state, [4, 4], [2, 4]);
    });

    it("3. Applies a chained hop move correctly", function () {
        const board = [
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 2, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 2, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 1, 0, 0, 0, 0],
            [0, 0, 0, 0, 1, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0]
        ];
        const state = {board, current_player: 1};
        const result = HKCheckers.play_turn(state, [6, 4], [0, 4]);

        const cleared = [[4, 4], [2, 4]];
        cleared.forEach(function (pos) {
            if (R.path(pos, result.board) !== 0) {
                throw new Error(
                    "Did not clear intermediate hop position " +
                    JSON.stringify(pos) + ":\n" +
                    display_board(result.board)
                );
            }
        });
        throw_if_invalid_play_turn(state, [6, 4], [0, 4]);
    });

    it("4. Correctly identifies Player 1 as winner", function () {
        const board = [
            [2, 2, 2, 2, 0, 0, 0, 0, 0],
            [2, 2, 2, 0, 0, 0, 0, 0, 0],
            [2, 2, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [2, 0, 0, 0, 1, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 1],
            [0, 0, 0, 0, 0, 0, 0, 1, 1],
            [0, 0, 0, 0, 0, 0, 1, 1, 1],
            [0, 0, 0, 0, 1, 0, 1, 1, 1]
        ];
        const state = {board, current_player: 1};
        const result = HKCheckers.play_turn(state, [8, 4], [8, 5]);
        if (result.winner !== 1) {
            throw new Error(
                "Winner was not set despite reaching goal triangle:\n" +
                display_board(result.board)
            );
        }
    });

    it("5. Correctly identifies Player 2 as winner", function () {
        const board = [
            [2, 2, 2, 2, 0, 0, 0, 0, 0],
            [2, 2, 2, 0, 0, 0, 0, 0, 0],
            [2, 2, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [2, 0, 0, 0, 1, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 1],
            [0, 0, 0, 0, 0, 0, 0, 1, 1],
            [0, 0, 0, 0, 0, 0, 1, 1, 1],
            [0, 0, 0, 0, 1, 0, 1, 1, 1]
        ];
        const state = {board, current_player: 2};
        const result = HKCheckers.play_turn(state, [4, 0], [3, 0]);
        if (result.winner !== 2) {
            throw new Error(
                "Winner was not set despite reaching goal triangle:\n" +
                display_board(result.board)
            );
        }
    });

    it("6. Throws if move is not valid", function () {
        const board = [
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 1, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0, 0]
        ];
        const state = {board: board, current_player: 1};
        var failed = false;

        try {
            HKCheckers.play_turn(state, [4, 4], [0, 0]);
            failed = true;
        } catch (e) {
            if (!(new RegExp("Invalid move")).test(e.message)) {
                console.log("FAIL: Wrong error message: " + e.message);
                failed = true;
            }
        }

        if (failed) {
            console.log("FAIL: invalid move was accepted/wrong error thrown");
        }
    });
});

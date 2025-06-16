import R from "./ramda.js";
/**
 * hongkongcheckers.js is a module created to play 'Chinese Checkers'
 * for 2 players, with a twist.
 * https://en.wikipedia.org/wiki/Chinese_checkers
 * @namespace HKCheckers
 * @author Charlotte Lo
 */
const HKCheckers = Object.create(null);

/**
 * A Board is a diamond-shaped triangular lattice grid with 10 pieces
 * per player placed in opposing triangular formations at opposite corners
 * (as seen in /docs/board.png).
 * Each playable cell hence has 6 adjacent neighbors that pieces
 * can move in the direction of.
 *
 * The board will be mapped as a 9x9 grid of playable cells (
 * as seen in /docs/boardmapping.png).
 * The playable cells are represented by a 2D arrary of [row][col] pairs of
 * marbles or empty cells.
 *
 * This way of mapping aims to simplify logic and state tracking.
 *
 * @memberof HKCheckers
 * @typedef {HKCheckers.Piece_or_empty[][]} Board
 */

/**
 * A Piece is a coloured marble that players move, with the aim of relocating
 * all their pieces into the opponent’s starting triangle.
 *
 * The pieces are represented by integers 1 or 2, where:
 * - 1 represents player 1's pieces,
 * - 2 represents player 2's pieces.
 *
 * @memberof HKCheckers
 * @typedef {(1 | 2)} Piece
 */

/**
 * Each cell can either hold a piece (1 or 2) or an empty position (0).
 * @memberof HKCheckers
 * @typedef {(HKCheckers.Piece | 0)} Piece_or_empty
 */

/**
 * A set of template piece strings for {@link HKCheckers.to_string_with_pieces}.
 * This is used to display the pieces in the console.
 * @memberof HKCheckers
 * @enum {string[]}
 * Displays pieces by their index.
 * @property {string[]} index ["0", "1", "2"]
 * Displays pieces as a white or red coloured marble or empty cell.
 * @property {string[]} marbles ["⚫", "⚪", "🔴"]
 */
HKCheckers.piece_strings = Object.freeze({
    "index": ["0", "1", "2"],
    "marbles": ["⚫", "⚪", "🔴"]
});

/**
 * Creates an empty 9x9 board where each cell is empty (0).
 *
 * @memberof HKCheckers
 * @function
 * @returns {HKCheckers.Board}
 */
HKCheckers.empty_board = function () {
    return R.repeat(R.repeat(0, 9), 9);
};

/**
 * A Position is a 2D coordinate representing a piece's position on the board
 * in the format: [row, col]
 *
 * @memberof HKCheckers
 * @typedef {[number, number]} Position
 */

/**
 * Starting positions of pieces in the 2D array representation of the board.
 *
 * - `player1Start`: [row, col] positions for Player 1 in Top-left corner
 * - `player2Start`: [row, col] positions for Player 2 in Bottom-right corner
 *
 * These coordinates are used to populate the board in
 * {@link HKCheckers.get_initial_board}.
 *
 * @memberof HKCheckers
 * @typedef {Object} Starting_Positions
 * @property {HKCheckers.Position[]} player_1_start
 * @property {HKCheckers.Position[]} player_2_start
 */
HKCheckers.starting_positions = Object.freeze({
    player_1_start: [
        [0, 0], [0, 1], [0, 2], [0, 3],
        [1, 0], [1, 1], [1, 2],
        [2, 0], [2, 1],
        [3, 0]
    ],
    player_2_start: [
        [8, 8], [8, 7], [8, 6], [8, 5],
        [7, 8], [7, 7], [7, 6],
        [6, 8], [6, 7],
        [5, 8]
    ]
});

/**
 * Places a piece at a given position on the board.
 *
 * @memberof HKCheckers
 * @function
 * @param {HKCheckers.Board} board - The board to update
 * @param {HKCheckers.Position} position - [row, col] coordinate
 * @param {HKCheckers.Piece} piece - 1 or 2
 * @returns {HKCheckers.Board}
 */
HKCheckers.place_piece = function (board, [row, col], piece) {
    return R.adjust(row, (r) => R.update(col, piece, r), board);
};

/**
 * Creates a new board with starting pieces in place.
 *
 * Uses {@link HKCheckers.starting_positions} for initial positions.
 * This function returns a new board instead of modifying the original board.
 *
 * @memberof HKCheckers
 * @function
 * @returns {HKCheckers.Board}
 */
HKCheckers.get_initial_board = function () {
    let board = HKCheckers.empty_board();


    // Place Player 1's pieces
    board = R.reduce(
        (b, pos) => HKCheckers.place_piece(b, pos, 1),
        board,
        HKCheckers.starting_positions.player_1_start
    );

    // Place Player 2's pieces
    board = R.reduce(
        (b, pos) => HKCheckers.place_piece(b, pos, 2),
        board,
        HKCheckers.starting_positions.player_2_start
    );

    return board;
};

/**
 * Converts the board into a visual string representation using marbles.
 * Useful for debugging in the console.
 *
 * @memberof HKCheckers
 * @function
 * @param {HKCheckers.Board} board - The board to render
 * @param {string[]} [symbols=HKCheckers.piece_strings.marbles]
 * @returns {string} The board as a printable string
 */
HKCheckers.to_string = (board) => R.pipe(
    R.map(R.pipe(
        R.map((cell) => HKCheckers.piece_strings.marbles[cell]),
        R.join(" ")
    )),
    R.join("\n")
)(board);

/**
 * All 6 movement directions for a hexagonal layout in 2D [row, col] space.
 * @memberof HKCheckers
 * @constant
 */
HKCheckers.directions = Object.freeze([
    [-1, 0],  // up
    [-1, 1],  // up-right
    [0, 1],   // right
    [1, 0],   // down
    [1, -1],  // down-left
    [0, -1]   // left
]);

/**
 * Returns all valid destination positions for a piece at a given position.
 * Includes adjacent step moves and all recursively valid hop moves.
 *
 * @memberof HKCheckers
 * @function
 * @param {HKCheckers.Board} board - The current board
 * @param {HKCheckers.Position} position - [row, col] of the piece to move
 * @returns {HKCheckers.Position[]} - List of valid positions
 */
HKCheckers.get_valid_moves = function (board, position) {
    const step_moves = get_step_moves(board, position);
    const hop_moves = get_recursive_hop_moves(board, position);
    return R.uniq([...step_moves, ...hop_moves]);
};

/**
 * Helper function to check whether a position is within bounds and empty.
 *
 * @param {HKCheckers.Board} board - The board to check against
 * @returns {(position: HKCheckers.Position) => boolean}
 */
const is_valid_position = function (board) {
    return function ([row, col]) {
        return (
            row >= 0 && row < 9 &&
            col >= 0 && col < 9 &&
            R.path([row, col], board) === 0
        );
    };
};

/**
 * Returns all adjacent step moves for a piece at a given position.
 *
 * @param {HKCheckers.Board} board - The board to check
 * @param {HKCheckers.Position} position - [row, col] of the piece
 * @returns {HKCheckers.Position[]} List of valid adjacent step positions
 */
const get_step_moves = function (board, position) {
    const row = position[0];
    const col = position[1];
    const is_valid = is_valid_position(board);

    return R.pipe(
        R.map(function (delta) {
            const delta_row = delta[0];
            const delta_col = delta[1];
            return [row + delta_row, col + delta_col];
        }),
        R.filter(is_valid)
    )(HKCheckers.directions);
};


/**
 * Returns all recursively valid hop destinations for a piece.
 *
 * @param {HKCheckers.Board} board - The board to check
 * @param {HKCheckers.Position} start - Starting position of the piece
 * @returns {HKCheckers.Position[]} List of reachable positions via hops
 */
const get_recursive_hop_moves = function (board, start) {
    const is_valid = is_valid_position(board);
    const visited = new Set();
    const hops = [];

    const explore = function (position) {
        const row = position[0];
        const col = position[1];
        let i = 0;

        while (i < HKCheckers.directions.length) {
            const delta = HKCheckers.directions[i];
            const delta_row = delta[0];
            const delta_col = delta[1];
            let x = 1;
            let searching = true;

            while (searching) {
                const mid = [row + delta_row * x, col + delta_col * x];
                const landing = [
                    row + delta_row * x * 2,
                    col + delta_col * x * 2
                ];

                const mid_value = R.path(mid, board);
                if (mid_value === undefined) {
                    searching = false;
                } else if (mid_value === 0) {
                    x += 1;
                } else {
                    if (is_valid(landing)) {
                        const key = landing.toString();
                        if (!visited.has(key)) {
                            visited.add(key);
                            hops.push(landing);
                            explore(landing);
                        }
                    }
                    searching = false;
                }
            }

            i += 1;
        }
    };

    explore(start);
    return hops;
};





/**
 * Moves a piece from one position to another.
 * Does this by placing a new piece at the destination
 * and removing the piece from the origin using
 * {@link HKCheckers.place_piece}.
 *
 * @memberof HKCheckers
 * @function
 * @param {HKCheckers.Board} board - The current board
 * @param {HKCheckers.Position} from - Origin position
 * @param {HKCheckers.Position} to - Destination position
 * @returns {HKCheckers.Board} A new board with the move applied
 */
HKCheckers.apply_move = function (board, from, to) {
    const piece = R.path(from, board);
    const board_after_removal = HKCheckers.place_piece(board, from, 0);
    return HKCheckers.place_piece(board_after_removal, to, piece);
};


/**
 * Returns the next player (1 → 2, 2 → 1).
 *
 * @memberof HKCheckers
 * @function
 * @param {1 | 2} player - The current player
 * @returns {1 | 2} The other player
 */
HKCheckers.next_player = function (player) {
    return (
        player === 1
        ? 2
        : 1
    );
};


/**
 * Checks if a player has won by filling the opponent's starting triangle.
 *
 * @memberof HKCheckers
 * @function
 * @param {HKCheckers.Board} board - The board to check
 * @param {HKCheckers.Piece} player - 1 or 2
 * @returns {boolean} Whether the player has won
 */
HKCheckers.is_winning_for_player = function (board, player) {
    const target_positions = (
        player === 1
        ? HKCheckers.starting_positions.player_2_start
        : HKCheckers.starting_positions.player_1_start
    );

    return R.all(function (pos) {
        const r = pos[0];
        const c = pos[1];
        return R.path([r, c], board) === player;
    }, target_positions);
};


/**
 * Applies a move and returns the updated game state.
 * Validates the move, applies it, switches player, and checks win.
 *
 * @memberof HKCheckers
 * @function
 * @param {Object} state - The current game state
 * @param {HKCheckers.Position} from - Starting position of piece
 * @param {HKCheckers.Position} to - Target position to move to
 * @returns {Object} Updated game state: { board, current_player, winner }
 */
HKCheckers.play_turn = function (state, from, to) {
    const {board, current_player} = state;

    // Validate move
    const valid_moves = HKCheckers.get_valid_moves(board, from);
    const is_valid = R.any(R.equals(to), valid_moves);
    if (!is_valid) {
        throw new Error(`Invalid move from ${from} to ${to}`);
    }

    // Apply move
    const updated_board = HKCheckers.apply_move(board, from, to);

    // Check win
    const winner = (
        HKCheckers.is_winning_for_player(updated_board, current_player)
        ? current_player
        : null
    );

    const next = (
        winner
        ? current_player
        : HKCheckers.next_player(current_player)
    );

    return {
        board: updated_board,
        current_player: next,
        winner
    };
};

export default Object.freeze(HKCheckers);

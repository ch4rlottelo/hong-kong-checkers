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
 * with named properties `row` and `col`.
 *
 * @memberof HKCheckers
 * @typedef {Object} Position
 * @property {number} row - Row index (0-based)
 * @property {number} col - Column index (0-based)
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
 * Returns all valid destination positions for a piece at any given position.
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
 * Returns different position checkers depending on type.
 * - "on_board": checks only bounds
 * - "empty": checks if cell is on board and empty (=== 0)
 * - "occupied": checks if cell is on board and contains a piece (1 or 2)
 *
 * @param {HKCheckers.Board} board
 * @returns {Object} { is_on_board, is_empty, is_occupied }
 */
const make_position_checkers = function (board) {
    const is_on_board = function ([row, col]) {
        return row >= 0 && row < 9 && col >= 0 && col < 9;
    };

    const is_empty = function (pos) {
        return is_on_board(pos) && R.path(pos, board) === 0;
    };

    const is_occupied = function (pos) {
        const val = R.path(pos, board);
        return is_on_board(pos) && (val === 1 || val === 2);
    };

    return {
        is_on_board: is_on_board,
        is_empty: is_empty,
        is_occupied: is_occupied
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

    const checkers = make_position_checkers(board);
    const is_empty = checkers.is_empty;

    return R.pipe(
        R.map(function (delta) {
            return [row + delta[0], col + delta[1]];
        }),
        R.filter(is_empty)
    )(HKCheckers.directions);
};


HKCheckers.get_step_moves = get_step_moves;

/**
 * Helper function that computes all valid landing positions in one direction
 * for a hop move. A hop must jump over an occupied cell (1 or 2) and land on
 * an empty cell (0). The function checks both before and after the mid cell
 * to ensure a clear path.
 *
 * @function get_clear_hop_landing
 * @param {function(HKCheckers.Position): number} get - Function that returns
 * the board value at a position.
 * @param {function(HKCheckers.Position): boolean} is_valid - Function that
 * checks if a position is on the board.
 * @param {number} row - Starting row of the hop.
 * @param {number} col - Starting column of the hop.
 * @param {number} delta_row - Row direction vector (e.g. -1, 0, 1).
 * @param {number} delta_col - Column direction vector (e.g. -1, 0, 1).
 * @param {number=} max_distance - Max distance to search for hop (default = 4)
 * @returns {HKCheckers.Position[]} List of valid landing positions.
 */
const get_clear_hop_landing = function (
    get,
    is_on_board,
    row,
    col,
    delta_row,
    delta_col,
    max_distance = 4
) {
    let hops = [];

    let x = 1;
    while (x <= max_distance) {
        const mid = [row + delta_row * x, col + delta_col * x];
        const landing = [row + delta_row * x * 2, col + delta_col * x * 2];

        if (!is_on_board(mid) || !is_on_board(landing)) {
            break;
        }

        let clear_before = true;
        let k = 1;
        while (k < x && clear_before) {
            if (get([row + delta_row * k, col + delta_col * k]) !== 0) {
                clear_before = false;
            }
            k += 1;
        }

        let clear_after = true;
        k = 1;
        while (k < x && clear_after) {
            if (get([mid[0] + delta_row * k, mid[1] + delta_col * k]) !== 0) {
                clear_after = false;
            }
            k += 1;
        }

        const mid_value = get(mid);
        const landing_value = get(landing);

        if (
            clear_before && clear_after &&
            (mid_value === 1 || mid_value === 2) &&
            landing_value === 0
        ) {
            hops.push(landing);
            break;
        }

        x += 1;
    }

    return hops;
};


/**
 * Recursively finds all valid hop destinations for a marble starting
 * at a given position. Allows multi-hop paths. The original start
 * position is treated as empty during exploration.
 *
 * @function get_recursive_hop_moves
 * @param {HKCheckers.Board} board - The current game board.
 * @param {HKCheckers.Position} start - Starting position of the marble.
 * @returns {HKCheckers.Position[]} All reachable hop destinations.
 */
const get_recursive_hop_moves = function (board, start) {
    const {is_on_board} = make_position_checkers(board);
    const visited = new Set();
    const hops = [];

    const get = function (pos) {
        return (
            R.equals(pos, start)
            ? 0
            : R.path(pos, board)
        );
    };

    const explore = function (pos) {
        const row = pos[0];
        const col = pos[1];
        let i = 0;

        while (i < HKCheckers.directions.length) {
            const dr = HKCheckers.directions[i][0];
            const dc = HKCheckers.directions[i][1];
            const new_hops = get_clear_hop_landing(
                get,
                is_on_board,
                row,
                col,
                dr,
                dc,
                4
            );

            let j = 0;
            while (j < new_hops.length) {
                const landing = new_hops[j];
                const key = landing.toString();
                if (!visited.has(key) && !R.equals(landing, start)) {
                    visited.add(key);
                    hops.push(landing);
                    explore(landing);
                }
                j += 1;
            }

            i += 1;
        }
    };

    explore(start);
    return hops;
};


/**
 * Returns the subset of valid destinations for a piece that are directly
 * reachable from the current position, either by a one-step move or a one-hop
 * jump. Used by the UI to highlight immediate move options when a player
 * selects a piece.
 *
 * @function HKCheckers.get_adjacent_in
 * @param {HKCheckers.Board} board - The current board state.
 * @param {HKCheckers.Position[]} valid - Full list of valid destinations
 * computed for the selected piece.
 * @param {HKCheckers.Position} current - The currently position of piece.
 * @param {boolean} first - True if this is the first move in the turn.
 * @param {HKCheckers.Position} [start] - The starting position for the turn;
 * treated as empty and excluded from final landing options.
 * @returns {HKCheckers.Position[]} List of destinations to highlight.
 */
HKCheckers.get_adjacent_in = function (board, valid, current, first, start) {
    if (!current || !Array.isArray(current)) {
        return [];
    }

    const [row, col] = current;
    const result = [];

    const {is_on_board} = make_position_checkers(board);

    const get = function (pos) {
        return (
            (start && R.equals(pos, start))
            ? 0
            : R.path(pos, board)
        );
    };

    if (first) {
        const step_moves = get_step_moves(board, current);
        result.push.apply(result, valid.filter(function (pos) {
            return step_moves.some(function (x) {
                return R.equals(pos, x);
            });
        }));
    }

    let i = 0;
    while (i < HKCheckers.directions.length) {
        const dr = HKCheckers.directions[i][0];
        const dc = HKCheckers.directions[i][1];
        const hops = get_clear_hop_landing(
            get,
            is_on_board,
            row,
            col,
            dr,
            dc,
            4
        );
        result.push.apply(result, hops);
        i += 1;
    }

    return R.uniq(result);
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

    const valid_moves = HKCheckers.get_valid_moves(board, from);
    const is_valid = R.any(R.equals(to), valid_moves);
    if (!is_valid) {
        throw new Error(`Invalid move from ${from} to ${to}`);
    }

    const updated_board = HKCheckers.apply_move(board, from, to);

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

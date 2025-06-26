/*jslint browser */
import HKCheckers from "./hongkongcheckers.js";
import R from "./ramda.js";

const CELL_IMAGES = ["black.png", "red.png", "white.png"];
const BOARD_SIZE = 9;

const instruction_slides = [
    `<h2>How to Play</h2>
    <div class="instruction-row">
    <p>
      To begin a move, click any one of your marbles to select it. Click the
      same marble again or another marble to cancel the selection.
      <br /><br />
      Valid destinations for a single step or hop will be highlighted — click
      one to move there. If additional hops are possible, new destinations will
      appear, allowing you to chain moves together.
      <br /><br />
      You may click <strong>Undo</strong> or <strong>Delete</strong> to reverse
      your move one hop at a time. Your original starting cell remains
      highlighted so you can return to it at any point.
      Once you are satisfied with your move, click <strong>End Turn</strong> or
      <strong>Space</strong>to confirm and switch to the next player. The
      <strong>Reset</strong> button restarts the game, and you can keep track
      of who's turn it is in the panel on the left.

    </div>`,

    `<h2>Objective</h2>
    <div class="instruction-row">
      <img src="assets/instructions1.png" alt="Goal triangles diagram"
      class="instruction-img-side">
      <p>
        Each player starts with <strong>10 marbles</strong> in a triangle on
        their side of the board.
        The goal is to be the <strong>first</strong> to move all 10 marbles into
        the <strong>other player's triangle</strong>.
        <br /><br />
        There are <strong>no ties</strong> — whoever finishes first wins, even
        if the other player finishes on their next turn.
        <br /><br />
        Play <strong>Rock–Paper–Scissors</strong> to decide who goes first!
      </p>
    </div>`,

    `<h2>Movement: Stepping</h2>
    <div class="instruction-row">
      <img src="assets/instructions2.png" alt="Example of hopping"
      class="instruction-img-side">
      <p>
        Players take turns moving a single marble, using <strong>one of two
        types of moves</strong>: stepping or hopping.
        <br /><br />
        A <strong>step</strong> means moving your marble into a <strong>single
        adjacent empty space</strong> in any direction —
        horizontal, vertical, or diagonal.
        <br /><br />
        You may only perform <strong>one step per turn</strong>, and a step
        cannot be combined with any hops.
      </p>
    </div>`,

    `<h2>Movement: Hopping</h2>
    <div class="instruction-row">
      <img src="assets/instructions3.png" alt="Example of hopping"
      class="instruction-img-side">
      <p>
        Hopping is where you jump over a marble to a space the same distance
        away on the opposite side.
        For example, the marble highlighted can hop over an adjacent marble
        outlined in <strong>blue</strong>
        and land in a space outlined in <strong>yellow</strong>.
        <br /><br />
        This move can be made over your own or your opponent’s marbles, and
        hops that skip over two or more marbles are
        <strong>not allowed</strong>.
      </p>
    </div>`,

    `<h2>Chain Hops</h2>
    <div class="instruction-row">
      <img src="assets/instructions4.png" alt="Chain hop example"
      class="instruction-img-side">
      <p>
        After making one valid hop, you may continue hopping over other marbles
        in the same turn — this is called a <strong>chain</strong>.
        Each hop must jump over a single marble and land exactly the
        <strong>same distance</strong> beyond it.
        <br /><br />
        You can change direction between hops, and may even hop over marbles you
        already jumped earlier in the same move.
      </p>
    </div>`
];

const el = (id) => document.getElementById(id);

let game_state = {
    board: HKCheckers.get_initial_board(),
    current_player: 1,
    winner: null
};

let selected_from = null;
let valid_destinations = [];
let move_stack = [];
let has_moved = false;
let current_slide = 0;

const render_board = function (custom_board) {
    const board_el = el("board");
    board_el.innerHTML = "";

    const board = custom_board || game_state.board;
    const row_indices = R.range(0, BOARD_SIZE);
    const col_indices = R.range(0, BOARD_SIZE);

    R.forEach(function (row) {
        R.forEach(function (col) {
            const cell_value = board[row][col];
            const div = document.createElement("div");

            div.className = "cell";
            div.dataset.row = row;
            div.dataset.col = col;

            div.style.backgroundImage = (
                "url('./assets/" +
                CELL_IMAGES[cell_value] +
                "')"
            );

            div.tabIndex = 0;
            div.setAttribute("role", "button");
            div.setAttribute("aria-label", `Cell at row ${row + 1},
            column ${col + 1}`);

            div.onkeydown = function (e) {
                if (e.key === "Enter" || e.key === " ") {
                    handle_cell_click(row, col);
                    e.preventDefault();
                }
            };


            if (
                selected_from &&
                R.any(R.equals([row, col]), valid_destinations)
            ) {
                div.classList.add("highlight");

                const from_value = game_state.board[
                    selected_from[0]
                ][selected_from[1]];

                if (from_value === 1) {
                    div.classList.add("highlight-red");
                } else if (from_value === 2) {
                    div.classList.add("highlight-white");
                }
            }

            div.onclick = function () {
                handle_cell_click(row, col);
            };

            board_el.appendChild(div);
        }, col_indices);
    }, row_indices);
};

const handle_cell_click = function (row, col) {
    const pos = [row, col];
    const cell_value = game_state.board[row][col];
    let all_valid;

    // CASE 1: No selection yet, select own marble
    if (!selected_from && cell_value === game_state.current_player) {
        selected_from = pos;
        all_valid = HKCheckers.get_valid_moves(
            game_state.board,
            selected_from
        );
        valid_destinations = HKCheckers.get_adjacent_in(
            game_state.board,
            all_valid,
            selected_from,
            true,
            selected_from
        );
        move_stack = [];
        has_moved = false;
        render_board();
        return;
    }

    // CASE 2: Clicked same marble again (before moving), deselects
    if (
        selected_from &&
        R.equals(pos, selected_from) &&
        move_stack.length === 0
    ) {
        selected_from = null;
        valid_destinations = [];
        move_stack = [];
        has_moved = false;
        render_board();
        return;
    }

    // CASE 3: Clicked a different marble (before moving), switches selection
    if (
        selected_from &&
        !has_moved &&
        !R.equals(pos, selected_from) &&
        cell_value === game_state.current_player
    ) {
        selected_from = pos;
        all_valid = HKCheckers.get_valid_moves(
            game_state.board,
            selected_from
        );
        valid_destinations = HKCheckers.get_adjacent_in(
            game_state.board,
            all_valid,
            selected_from,
            true,
            selected_from
        );
        move_stack = [];
        has_moved = false;
        render_board();
        return;
    }

    // CASE 4: First move
    if (selected_from && !has_moved) {
        if (R.any(R.equals(pos), valid_destinations)) {
            move_stack.push(pos);
            update_action_buttons();
            has_moved = true;

            all_valid = HKCheckers.get_valid_moves(
                game_state.board,
                selected_from
            );

            const step_moves = HKCheckers.get_step_moves(
                game_state.board,
                selected_from
            );

            const is_step = R.any(R.equals(pos), step_moves);

            if (is_step) {
                valid_destinations = [selected_from];
            } else {
                valid_destinations = HKCheckers.get_adjacent_in(
                    game_state.board,
                    all_valid,
                    pos,
                    false,
                    selected_from
                );
                valid_destinations = R.uniq([
                    ...valid_destinations,
                    selected_from
                ]);
            }

            render_preview_move(pos);
        }
        return;
    }

    // CASE 5: Continue hopping
    if (has_moved && move_stack.length > 0) {
        if (R.any(R.equals(pos), valid_destinations)) {
            if (R.equals(pos, selected_from)) {
                move_stack = [];
                has_moved = false;

                all_valid = HKCheckers.get_valid_moves(
                    game_state.board,
                    selected_from
                );
                valid_destinations = HKCheckers.get_adjacent_in(
                    game_state.board,
                    all_valid,
                    selected_from,
                    true,
                    selected_from
                );
                render_board();
                update_action_buttons();
                return;
            }

            move_stack.push(pos);
            update_action_buttons();

            all_valid = HKCheckers.get_valid_moves(
                game_state.board,
                selected_from
            );
            valid_destinations = HKCheckers.get_adjacent_in(
                game_state.board,
                all_valid,
                pos,
                false,
                selected_from
            );
            valid_destinations = R.uniq([
                ...valid_destinations,
                selected_from
            ]);
            render_preview_move(pos);
        }
    }
};

const render_preview_move = function (target_pos) {
    const preview = R.clone(game_state.board);
    const sr = selected_from[0];
    const sc = selected_from[1];
    preview[sr][sc] = 0;

    const tr = target_pos[0];
    const tc = target_pos[1];
    preview[tr][tc] = game_state.current_player;

    render_board(preview);
};

const handle_end_turn = function () {
    if (move_stack.length === 0) {
        return;
    }

    const final_pos = R.last(move_stack);

    try {
        game_state = HKCheckers.play_turn(
            game_state,
            selected_from,
            final_pos
        );
    } catch (err) {
        console.error(err.message);
        return;
    }

    selected_from = null;
    valid_destinations = [];
    move_stack = [];
    has_moved = false;

    update_ui();
    update_action_buttons();
};

const handle_undo = function () {
    if (move_stack.length === 0) {
        return;
    }

    move_stack.pop();
    const last_pos = R.last(move_stack);

    if (!last_pos || R.equals(last_pos, selected_from)) {
        selected_from = null;
        valid_destinations = [];
        move_stack = [];
        has_moved = false;
        render_board();
        update_action_buttons();
        return;
    }

    const all_valid = HKCheckers.get_valid_moves(
        game_state.board,
        selected_from
    );

    valid_destinations = HKCheckers.get_adjacent_in(
        game_state.board,
        all_valid,
        last_pos,
        false
    );

    valid_destinations = R.uniq([...valid_destinations, selected_from]);

    has_moved = true;
    render_preview_move(last_pos);
};

const rotate_board_for_player = function (player) {
    const is_flipped = (player === 1);

    const shadow = (
        is_flipped
        ? "var(--shadow-flipped)"
        : "var(--shadow-default)"
    );

    const gradient = (
        is_flipped
        ? "var(--gradient-flipped)"
        : "var(--gradient-default)"
    );

    const rotation = (
        is_flipped
        ? "180deg"
        : "0deg"
    );

    document.documentElement.style.setProperty(
        "--board-rotation",
        rotation
    );

    document.documentElement.style.setProperty(
        "--board-shadow",
        shadow
    );

    document.documentElement.style.setProperty(
        "--board-gradient",
        gradient
    );
};

const update_ui = function () {
    render_board();
    rotate_board_for_player(game_state.current_player);

    const player_num = game_state.current_player;
    const current_name = (
        el("player" + player_num + "_name").value ||
        "Player " + player_num
    );

    el("current_player_name").textContent = current_name;

    const marble = (
        player_num === 1
        ? "red"
        : "white"
    );

    el("current_marble").src = "assets/" + marble + ".png";

    if (game_state.winner) {
        const win_popup = el("win-popup");
        const win_message = el("win-message");

        const winner_num = game_state.winner;
        const winner_name = (
            el("player" + winner_num + "_name").value ||
            "Player " + winner_num
        );

        win_message.textContent = winner_name + " wins!";
        win_popup.classList.remove("hidden");
    }
};

const update_action_buttons = function () {
    const moved = move_stack.length > 0;

    el("undo_btn").disabled = !moved;
    el("end_turn_btn").disabled = !moved;

    el("undo_btn").classList.toggle("disabled", !moved);
    el("end_turn_btn").classList.toggle("disabled", !moved);
};

const reset_game = function () {
    game_state = {
        board: HKCheckers.get_initial_board(),
        current_player: 1,
        winner: null
    };

    selected_from = null;
    valid_destinations = [];
    move_stack = [];
    has_moved = false;

    el("reset_confirm").classList.remove("show");
    el("reset_btn").classList.remove("hidden");
    el("win-popup").classList.add("hidden");

    update_ui();
    update_action_buttons();
};

const update_instruction_dots = function () {
    const dot_container = el("instruction_dots");
    dot_container.innerHTML = "";

    R.forEach(function (i) {
        const dot = document.createElement("div");
        dot.classList.add("dot");

        if (i === current_slide) {
            dot.classList.add("active");
        }

        dot_container.appendChild(dot);
    }, R.range(0, instruction_slides.length));
};

const update_instruction_slide = function () {
    el("instruction_content").innerHTML =
    instruction_slides[current_slide];
    update_instruction_dots();
};

el("undo_btn").onclick = handle_undo;
el("end_turn_btn").onclick = handle_end_turn;

el("reset_btn").onclick = function () {
    el("reset_confirm").classList.add("show");
    el("reset_btn").classList.add("hidden");
};

el("confirm_yes").onclick = reset_game;
el("play_again_btn").onclick = reset_game;

el("confirm_no").onclick = function () {
    el("reset_confirm").classList.remove("show");
    el("reset_btn").classList.remove("hidden");
};

el("instructions_btn").onclick = function () {
    current_slide = 0;
    update_instruction_slide();
    el("instruction_popup").classList.remove("hidden");
};

el("next_instruction").onclick = function () {
    current_slide = (
        (current_slide + 1) % instruction_slides.length
    );
    update_instruction_slide();
};

el("close_popup").onclick = function () {
    el("instruction_popup").classList.add("hidden");
};

el("close_win_popup").onclick = function () {
    el("win-popup").classList.add("hidden");
};

update_ui();
update_action_buttons();

window.addEventListener("keydown", function (e) {
    // 'Backspace' for Mac delete key, 'Delete' for full keyboards
    if (e.key === "Backspace" || e.key === "Delete") {
        handle_undo();
        e.preventDefault(); // Prevent browser going back
    }

    if (e.code === "Space") {
        handle_end_turn();
        e.preventDefault(); // Prevent page scroll
    }
});

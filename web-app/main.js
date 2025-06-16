import R from "./ramda.js";
import HKCheckers from "./hongkongcheckers.js";

const boardElement = document.getElementById("board");
const currentPlayerText = document.getElementById("current-player");
const winnerMessage = document.getElementById("winner-message");
const undoButton = document.getElementById("undo-button");
const endTurnButton = document.getElementById("end-turn-button");
const resetButton = document.getElementById("reset-button");

let gameState = {
  board: HKCheckers.get_initial_board(),
  current_player: 1,
  winner: null,
};

let moveHistory = [];
let moveChain = [];

const renderBoard = () => {
  boardElement.innerHTML = "";
  gameState.board.forEach((row, r) => {
    row.forEach((cell, c) => {
      const div = document.createElement("div");
      div.className = "cell";
      if (cell === 1) div.classList.add("player1");
      else if (cell === 2) div.classList.add("player2");
      else div.classList.add("empty");

      const isSelected = moveChain.length && R.equals(moveChain[moveChain.length - 1], [r, c]);
      if (isSelected) div.classList.add("selected");

      div.onclick = () => handleClick(r, c);
      boardElement.appendChild(div);
    });
  });
  currentPlayerText.textContent = `Current: Player ${gameState.current_player}`;

  if (gameState.winner) {
    winnerMessage.hidden = false;
    winnerMessage.textContent = `Player ${gameState.winner} wins!`;
  } else {
    winnerMessage.hidden = true;
  }
};

const handleClick = (row, col) => {
  const selected = [row, col];
  const last = moveChain[moveChain.length - 1];

  if (!moveChain.length && gameState.board[row][col] === gameState.current_player) {
    moveChain.push(selected);
  } else if (last && isValidNextMove(last, selected)) {
    moveChain.push(selected);
  }
  renderBoard();
  highlightValidMoves();
};

const isValidNextMove = (from, to) => {
  const validMoves = HKCheckers.get_valid_moves(gameState.board, from);
  return R.any(R.equals(to), validMoves);
};

const highlightValidMoves = () => {
  const last = moveChain[moveChain.length - 1];
  if (!last) return;
  const validMoves = HKCheckers.get_valid_moves(gameState.board, last);

  const cells = boardElement.children;
  validMoves.forEach(([r, c]) => {
    const index = r * 9 + c;
    if (cells[index]) cells[index].classList.add("highlight");
  });
};

undoButton.onclick = () => {
  moveChain.pop();
  renderBoard();
  highlightValidMoves();
};

endTurnButton.onclick = () => {
  if (moveChain.length < 2) return;

  const from = moveChain[0];
  const to = moveChain[moveChain.length - 1];
  moveHistory.push(gameState);
  gameState = HKCheckers.play_turn(gameState, from, to);

  moveChain = [];
  renderBoard();
};

resetButton.onclick = () => {
  gameState = {
    board: HKCheckers.get_initial_board(),
    current_player: 1,
    winner: null,
  };
  moveChain = [];
  renderBoard();
};

renderBoard();

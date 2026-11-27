(function (root) {
  'use strict';

  const SIZE = 5;
  const TILE_COUNT = SIZE * SIZE;
  const GROWTH = [0, 0, 5, 12, 0, 5, 12];
  const HARVEST = 30;

  function adjacent(first, second) {
    const distance = Math.abs(Math.floor(first / SIZE) - Math.floor(second / SIZE))
      + Math.abs(first % SIZE - second % SIZE);
    return distance === 1;
  }

  function ripe(tile) {
    return tile !== 0 && tile % 3 === 0;
  }

  function canMerge(board, from, to) {
    const tile = board[from];
    return Boolean(tile && !ripe(tile) && board[to] === tile && adjacent(from, to));
  }

  function finished(board) {
    return !board.some((tile, index) => tile === 0 || ripe(tile)
      || (index % SIZE < SIZE - 1 && canMerge(board, index, index + 1))
      || (index + SIZE < TILE_COUNT && canMerge(board, index, index + SIZE)));
  }

  function drawTile(random) {
    const roll = random();
    if (roll < 0.42) return 1;
    if (roll < 0.84) return 4;
    return roll < 0.92 ? 2 : 5;
  }

  function start(random = Math.random) {
    const board = Array(TILE_COUNT).fill(0);
    board[7] = 5;
    board[11] = 1;
    board[12] = 1;
    board[16] = 4;
    board[21] = 4;
    return { board, score: 0, next: drawTile(random), turns: 0 };
  }

  function play(game, action, random = Math.random) {
    const { type, from, to } = action;
    if (!Number.isInteger(to) || to < 0 || to >= TILE_COUNT) return null;
    const current = game.board[to];
    const board = game.board.slice();
    let next = game.next;
    let points = 0;
    switch (type) {
      case 'plant':
        if (current !== 0) return null;
        board[to] = next;
        next = drawTile(random);
        break;
      case 'merge':
        if (!Number.isInteger(from) || !canMerge(board, from, to)) return null;
        board[from] = 0;
        board[to] = current + 1;
        points = GROWTH[board[to]];
        break;
      case 'harvest':
        if (!ripe(current)) return null;
        board[to] = 0;
        points = HARVEST;
        break;
      default:
        return null;
    }
    return { game: { board, score: game.score + points, next, turns: game.turns + 1 }, points };
  }

  function valid(game) {
    return Boolean(game && Array.isArray(game.board) && game.board.length === TILE_COUNT
      && game.board.every(tile => Number.isInteger(tile) && tile >= 0 && tile <= 6)
      && [1, 2, 4, 5].includes(game.next)
      && Number.isSafeInteger(game.score) && game.score >= 0
      && Number.isSafeInteger(game.turns) && game.turns >= 0);
  }

  root.GardenRules = Object.freeze({ SIZE, TILE_COUNT, ripe, canMerge, finished, start, play, valid });
}(globalThis));

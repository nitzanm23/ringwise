/**
 * RingWise: a board that solves itself, for the home screen and the product page.
 *
 * It plays the coach's own moves on four disks, slowly, with the coach's reason for each move
 * as the caption, then carries the stack back the other way. It is the shortest way to show
 * what the game is: the puzzle, and a coach that explains it. The moves and reasons were
 * worked out by the Python coach and saved in src/content/attract.json (python/src/ringwise/
 * content.py), in each language, so the product page shows them without starting Python. The
 * tour plays in the page's language.
 */

import tours from "../../content/attract.json";
import { Board2D } from "./board2d";
import { applyMove, stacked } from "./pegs";

/** Returns the figure with the board and its caption, and a function that stops it. */
export function attract(motion: boolean): {
  element: HTMLElement;
  stop: () => void;
} {
  const view = new Board2D();
  const caption = document.createElement("p");
  caption.className = "attract-caption";
  const figcaption = document.createElement("figcaption");
  figcaption.append(caption);
  const element = document.createElement("figure");
  element.className = "attract";
  element.append(view.element, figcaption);
  const tour = document.documentElement.lang === "he" ? tours.he : tours.en;
  let board = stacked(tour.disks, 0);
  let running = true;
  view.show(board, 3, tour.legs[0]!.goal);
  view.setSpeed(motion ? 700 : 0);
  const wait = (milliseconds: number) =>
    new Promise((resolve) => setTimeout(resolve, milliseconds));
  const loop = async () => {
    while (running) {
      for (const leg of tour.legs) {
        view.show(board, 3, leg.goal);
        for (const move of leg.moves) {
          caption.textContent = move.reason;
          await wait(motion ? 1500 : 2600);
          if (!running) return;
          board = applyMove(board, move);
          await view.move(move, board);
        }
        caption.textContent = tour.solved;
        await wait(2400);
        if (!running) return;
      }
    }
  };
  void loop();
  return {
    element,
    stop: () => {
      running = false;
      view.destroy();
    },
  };
}

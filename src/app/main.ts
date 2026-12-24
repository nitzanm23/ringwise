/**
 * RingWise: the game's entry point, for the web app and the desktop app.
 *
 * Loads the fonts and styles, then starts the App with its screens. The Academy route opens the
 * lesson list, or a lesson when the URL names one. Rubik carries the Hebrew letters.
 */

import "@fontsource-variable/bricolage-grotesque/wght.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import "@fontsource-variable/rubik/wght.css";
import "../styles/tokens.css";
import "../styles/base.css";
import "../styles/board.css";
import "../styles/app/screens.css";
import "../styles/app/play.css";
import "../styles/app/dialogs.css";
import "../styles/app/narrow.css";
import { App } from "./app";
import { homeScreen } from "./screens/home";
import { lessonScreen } from "./screens/lesson";
import {
  academyScreen,
  climbScreen,
  playScreen,
  puzzlesScreen,
} from "./screens/menus";

const root = document.querySelector<HTMLElement>("#app")!;
const app = new App(root, {
  home: homeScreen,
  climb: climbScreen,
  puzzles: puzzlesScreen,
  academy: (app, root, path) =>
    path[0] ? lessonScreen(app, root, path) : academyScreen(app, root, path),
  play: playScreen,
});
document.documentElement.classList.toggle("desktop", __DESKTOP__);
void app.start();

/**
 * RingWise: the product page's script.
 *
 * Runs the board the coach solves in the hero and the Menu button on narrow screens, and points
 * the main download button at the installer for this computer. Without JavaScript the page still
 * works: the hero says what the board would show, and the button goes to the download section.
 * The same script runs the Hebrew page at /he/, in that page's language, and remembers a
 * language picked in the header.
 */

import "@fontsource-variable/bricolage-grotesque/wght.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import "@fontsource-variable/rubik/wght.css";
import "../styles/tokens.css";
import "../styles/base.css";
import "../styles/board.css";
import "../styles/site.css";

import { attract } from "../app/board/attract";
import {
  browserStorage,
  pageLang,
  rememberLanguagePicks,
  useLanguage,
} from "../i18n";
import { SITE } from "../i18n/site";
import { startMenu } from "./menu";
import { platformOf, type Platform } from "./platform";

const RELEASES =
  "https://github.com/nitzanm23/ringwise/releases/latest/download/";

const FILES: Record<Exclude<Platform, "other">, string> = {
  mac: "RingWise-macOS-AppleSilicon.dmg",
  windows: "RingWise-Windows-Setup.exe",
};

const text = SITE[pageLang(document)];

/** Starts the self-solving board in the hero. */
function startBoard(): void {
  const host = document.querySelector<HTMLElement>("[data-attract]");
  if (!host) return;
  const motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  host.append(attract(motion).element);
}

/** Points the main button at this computer's installer, when there is one. */
function startDownload(): void {
  const platform = platformOf(navigator.userAgent, navigator.maxTouchPoints);
  const button = document.querySelector<HTMLAnchorElement>(
    "[data-download-main]",
  );
  const note = document.querySelector<HTMLElement>("[data-download-note]");
  document.documentElement.dataset.platform = platform;
  if (platform === "other" || !button || !note) return;
  button.href = RELEASES + FILES[platform];
  button.textContent = text[platform].label;
  note.textContent = text[platform].note;
}

// The board labels its goal peg in the page's language.
useLanguage(pageLang(document));
rememberLanguagePicks(document, browserStorage());
startBoard();
startDownload();
const header = document.querySelector<HTMLElement>(".site-header");
if (header) startMenu(header, "(max-width: 1001px)");
for (const year of document.querySelectorAll("[data-year]"))
  year.textContent = String(new Date().getFullYear());

/**
 * RingWise: the engine of the desktop app, which calls Python through pywebview.
 *
 * pywebview puts each public method of DesktopApi (ringwise/desktop/api.py) on
 * window.pywebview.api, as a function that returns a promise. call() runs the same Engine the
 * web app runs in Pyodide, in the computer's own Python. A problem comes back as { error }
 * instead of an exception, which this class turns into a rejected promise, so the screens
 * handle it the same way as in the browser.
 */

import type { CallName, Calls, Engine, Versions } from "./types";

type Saved = "progress" | "settings";

/** The methods of DesktopApi the page calls */
export interface DesktopApi {
  call(name: string, args: string): Promise<string | { error: string }>;
  load(kind: Saved): Promise<string | null>;
  save(kind: Saved, json: string): Promise<{ error: string } | null>;
  versions(): Promise<Versions>;
}

declare global {
  interface Window {
    pywebview?: { api: DesktopApi };
  }
}

/** pywebview's API, once pywebview has put it on the window */
export function desktopApi(): Promise<DesktopApi> {
  return new Promise((resolve) => {
    if (window.pywebview?.api) resolve(window.pywebview.api);
    else
      window.addEventListener(
        "pywebviewready",
        () => resolve(window.pywebview!.api),
        { once: true },
      );
  });
}

/** The engine of the desktop app: the computer's own Python, through pywebview */
export class DesktopEngine implements Engine {
  readonly kind = "desktop";
  readonly ready: Promise<Versions>;

  constructor(private api: Promise<DesktopApi> = desktopApi()) {
    this.ready = api.then((found) => found.versions());
  }

  async call<K extends CallName>(
    name: K,
    ...args: Calls[K][0]
  ): Promise<Calls[K][1]> {
    const answer = await (await this.api).call(name, JSON.stringify(args));
    if (typeof answer !== "string") throw new Error(answer.error);
    return JSON.parse(answer) as Calls[K][1];
  }
}

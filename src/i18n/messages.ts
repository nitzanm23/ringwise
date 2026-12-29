/**
 * RingWise: everything the game's screens say, in English and Hebrew.
 *
 * The screens are built in code, so their words live here: the menus, the game, the lessons'
 * frame, the dialogs, and the messages. What the coach says, the lessons themselves, the review
 * and the names of games come from the Python engine, in the same language (ringwise/words.py).
 * Messages that take values are functions, so TypeScript checks that both languages take the
 * same values and that neither misses one.
 */

import type { Lang } from "./lang";

export type { Lang };

type Verdict = "best" | "detour" | "undo" | "blocked";

export interface Messages {
  /** "disk 3": a disk's name inside a sentence. */
  disk(number: number): string;
  /** "Disk 3": a disk's name at the start of a sentence. */
  Disk(number: number): string;
  disks(count: number): string;
  pegs(count: number): string;
  moves(count: number): string;
  stars(count: number, of: number): string;
  verdicts: Record<Verdict, string>;
  /** The word under the goal peg on the 2D board. */
  goal: string;
  boot: { starting: string; failed: string; retry: string };
  bar: {
    home: string;
    settings: string;
    about: string;
    menu: string;
    back: string;
  };
  home: {
    title: [string, string];
    lede: string;
    start: string;
    continue(step: number): string;
    nextLesson: string;
    firstLesson: string;
    modes: string;
    climb: string;
    climbText: string;
    climbStatus(solved: number, total: number, stars: number): string;
    daily: string;
    dailyText(disks: number, pegs: number, minimum: number): string;
    notSolved: string;
    puzzles: string;
    puzzlesText: string;
    solved(count: number, total: number): string;
    academy: string;
    academyText: string;
    lessonsDone(count: number, total: number): string;
    free: string;
    freeText: string;
    chooseSize: string;
  };
  lists: {
    climbText: string;
    step(number: number): string;
    puzzlesText: string;
    today: string;
    daily: string;
    set: string;
    puzzle(number: number): string;
    academyText: string;
    notStarted: string;
    locked: string;
    best(moves: number): string;
    allPuzzles: string;
    morePuzzles: string;
  };
  play: {
    trace: string;
    moves: string;
    left: string;
    time: string;
    undo: string;
    redo: string;
    hint: string;
    show: string;
    stop: string;
    restart: string;
    start(peg: string, minimum: number): string;
    lessonStart: string;
    noGame(id: string): string;
    shortcuts: string;
    goal(peg: string, minimum: number): string;
    lifted(disk: number): string;
    putBack: string;
    empty(peg: string): string;
    moved(disk: number, peg: string): string;
    undone(disk: number, peg: string): string;
    redone(disk: number, peg: string): string;
    startingOver: string;
    stopped: string;
    coachSolved: string;
    blocked(disk: number, peg: string): string;
    mark(disk: number, peg: string, verdict: string): string;
    peg(
      peg: string,
      goal: boolean,
      count: number,
      top: number | null,
      held: boolean,
    ): string;
  };
  review: {
    /** The legend under the trace of moves. */
    legend: Record<Verdict, string>;
    outOf: string;
    parts: string;
    trace: string;
    move(disk: number, peg: string): string;
    finePrint: string;
    perfect: string;
    solved: string;
    menu: string;
    again: string;
  };
  lesson: {
    back: string;
    academy: string;
    of(number: number, total: number): string;
    steps: string;
    nav: string;
    finish: string;
    skip: string;
    next: string;
    again: string;
    moveOne(from: string, to: string): string;
    carry(count: number, from: string, to: string): string;
    watchDone(moves: number, disks: number): string;
    watchAt(move: number, total: number): string;
    pause: string;
    done: string;
    play: string;
    openSteps: string;
    coachSolved: string;
    fewestDone(moves: number): string;
    notFewest(moves: number, minimum: number): string;
    taskDone(moves: number): string;
    right: string;
    wrong: string;
    tryAgain: string;
    complete: string;
    starFinish: string;
    starQuestion: string;
    noStarQuestion: string;
    starFewest: string;
    noStarFewest: string;
    following(number: number, title: string): string;
    toClimb: string;
    all: string;
  };
  settings: {
    title: string;
    done: string;
    view: string;
    viewNote: string;
    coach: string;
    coachNote: string;
    showLeft: string;
    sound: string;
    volume: string;
    motion: string;
    system: string;
    full: string;
    reduced: string;
    language: string;
    languageNote: string;
  };
  about: { title: string; text: string; source: string; close: string };
  free: {
    title: string;
    disks: string;
    pegs: string;
    fourPegs(most: number): string;
    cancel: string;
    play: string;
  };
  help: {
    title: string;
    text: string;
    caption: string;
    close: string;
    keys: [string, string][];
  };
  credit: { kind: string; built(year: number): string };
}

export const en: Messages = {
  disk: (number) => `disk ${number}`,
  Disk: (number) => `Disk ${number}`,
  disks: (count) => (count === 1 ? "1 disk" : `${count} disks`),
  pegs: (count) => `${count} pegs`,
  moves: (count) => (count === 1 ? "1 move" : `${count} moves`),
  stars: (count, of) => `${count} of ${of} stars`,
  verdicts: {
    best: "Best move",
    detour: "Detour",
    undo: "Took back",
    blocked: "Not allowed",
  },
  goal: "goal",
  boot: {
    starting: "Starting the Python engine",
    failed: "The game's Python engine didn't start",
    retry: "Try again",
  },
  bar: {
    home: "Home",
    settings: "Settings",
    about: "About RingWise",
    menu: "Menu",
    back: "Back to the menu",
  },
  home: {
    title: ["Move the tower.", "Learn the plan."],
    lede: "The Tower of Hanoi, with a coach that judges every move and tells you why the best one is best. Solve it in 2D or 3D, and learn the recursion behind it in six short lessons.",
    start: "Start playing",
    continue: (step) => `Continue: step ${step}`,
    nextLesson: "Next lesson",
    firstLesson: "First lesson",
    modes: "Ways to play",
    climb: "The climb",
    climbText: "Ten steps, from 3 disks to 8, then four pegs.",
    climbStatus: (solved, total, stars) =>
      `${solved} of ${total} solved, ${stars} stars`,
    daily: "Daily puzzle",
    dailyText: (disks, pegs, minimum) =>
      `A new scrambled board every day. Today: ${disks} disks, ${pegs} pegs, ${minimum} moves.`,
    notSolved: "Not solved yet",
    puzzles: "Puzzles",
    puzzlesText:
      "Boards that start in the middle of a game. Find the shortest way home.",
    solved: (count, total) => `${count} of ${total} solved`,
    academy: "Academy",
    academyText: "Six short lessons on the plan behind the puzzle.",
    lessonsDone: (count, total) => `${count} of ${total} lessons`,
    free: "Free play",
    freeText: "Any size: 1 to 10 disks, three or four pegs.",
    chooseSize: "Choose a size",
  },
  lists: {
    climbText:
      "Ten steps. Each one opens when the step before it is solved. Three stars means the fewest moves without a hint.",
    step: (number) => `Step ${number}`,
    puzzlesText:
      "These boards start in the middle of a game, and the goal can be any peg. The coach knows the shortest way home from every position.",
    today: "Today",
    daily: "Daily puzzle",
    set: "The set",
    puzzle: (number) => `Puzzle ${number}`,
    academyText:
      "Six short lessons, from the one rule to the recursion behind every solution. Each has something to read, a board to solve, and a question.",
    notStarted: "Not started",
    locked: "Solve the step before",
    best: (moves) => `Best ${moves}`,
    allPuzzles: "All puzzles",
    morePuzzles: "More puzzles",
  },
  play: {
    trace: "Your moves, colored by the coach's verdict",
    moves: "Moves",
    left: "Left",
    time: "Time",
    undo: "Undo",
    redo: "Redo",
    hint: "Hint",
    show: "Show me",
    stop: "Stop",
    restart: "Start over",
    start: (peg, minimum) =>
      `Move the stack to peg ${peg}. The fewest moves is ${minimum}.`,
    lessonStart: "Your turn. The coach comments on each move.",
    noGame: (id) => `There is no game ${id}.`,
    shortcuts: "Keyboard shortcuts",
    goal: (peg, minimum) => `Goal: peg ${peg} · Fewest moves: ${minimum}`,
    lifted: (disk) => `Disk ${disk} lifted. Choose a peg for it.`,
    putBack: "Put back.",
    empty: (peg) => `Peg ${peg} is empty.`,
    moved: (disk, peg) => `Disk ${disk} to peg ${peg}.`,
    undone: (disk, peg) =>
      `Undone: disk ${disk} is back on peg ${peg}. Undo is free.`,
    redone: (disk, peg) => `Redone: disk ${disk} to peg ${peg}.`,
    startingOver: "Starting over. The count is back to zero.",
    stopped: "Stopped. Carry on from here.",
    coachSolved:
      "Solved by the coach. Start over to try it yourself, and it will count.",
    blocked: (disk, peg) => `Blocked: disk ${disk} to peg ${peg}`,
    mark: (disk, peg, verdict) =>
      `Disk ${disk} to peg ${peg}, ${verdict.toLowerCase()}`,
    peg: (peg, goal, count, top, held) =>
      `Peg ${peg}${goal ? ", the goal" : ""}: ${count} ${count === 1 ? "disk" : "disks"}` +
      `${top === null ? "" : `, disk ${top} on top`}${held ? ", lifted" : ""}`,
  },
  review: {
    legend: {
      best: "Best",
      detour: "Detour",
      undo: "Took back",
      blocked: "Not allowed",
    },
    outOf: "/ 100",
    parts: "How the score is made",
    trace: "Every move, colored by verdict",
    move: (disk, peg) => `disk ${disk} to peg ${peg}`,
    finePrint: "Speed never counts. This scores this game, not you.",
    perfect: "Perfect",
    solved: "Solved",
    menu: "Menu",
    again: "Play again",
  },
  lesson: {
    back: "Back",
    academy: "Academy",
    of: (number, total) => `Lesson ${number} of ${total}`,
    steps: "Steps",
    nav: "Lesson steps",
    finish: "Finish",
    skip: "Skip",
    next: "Next",
    again: "Again",
    moveOne: (from, to) => `Move disk 1 from ${from} to ${to}`,
    carry: (count, from, to) => `Carry ${count} disks from ${from} to ${to}`,
    watchDone: (moves, disks) =>
      `Done: ${moves} moves, which is 2^${disks} - 1.`,
    watchAt: (move, total) => `Move ${move} of ${total}`,
    pause: "Pause",
    done: "Done",
    play: "Play",
    openSteps: "Open steps of the plan",
    coachSolved:
      "The coach solved it. Start over and solve it yourself to complete the task.",
    fewestDone: (moves) =>
      `Solved in ${moves} moves, the fewest. Task complete.`,
    notFewest: (moves, minimum) =>
      `Solved in ${moves} moves. The fewest is ${minimum}: start over to try for it, or go on.`,
    taskDone: (moves) => `Solved in ${moves} moves. Task complete.`,
    right: "Right. ",
    wrong: "Not quite. ",
    tryAgain: "Look at the rule again and try another answer.",
    complete: "Lesson complete",
    starFinish: "One star for finishing the lesson.",
    starQuestion: "One star for getting the question right the first time.",
    noStarQuestion:
      "The first answer was wrong, so no star for the question. Retake the lesson to earn it.",
    starFewest: "One star for solving the task in the fewest moves.",
    noStarFewest: "No star for the task: it wasn't solved in the fewest moves.",
    following: (number, title) => `Lesson ${number}: ${title}`,
    toClimb: "Put it to work in the climb",
    all: "All lessons",
  },
  settings: {
    title: "Settings",
    done: "Done",
    view: "View",
    viewNote: "3D needs WebGL",
    coach: "Coach after each move",
    coachNote: "Says if a move was best and why",
    showLeft: "Show moves left",
    sound: "Sound",
    volume: "Volume",
    motion: "Motion",
    system: "System",
    full: "Full",
    reduced: "Reduced",
    language: "Language",
    languageNote: "A game in progress starts again",
  },
  about: {
    title: "About RingWise",
    text: "The Tower of Hanoi with a coach that explains every move, and an Academy that teaches the plan behind it.",
    source: "Source code on GitHub",
    close: "Close",
  },
  free: {
    title: "Free play",
    disks: "Disks",
    pegs: "Pegs",
    fourPegs: (most) => `Four pegs go up to ${most} disks.`,
    cancel: "Cancel",
    play: "Play",
  },
  help: {
    title: "How to move",
    text: "Click a peg to lift its top disk, then click where it should go. You can also drag a disk, or tap on a phone. In 3D, drag the background to turn the board, and double-click to face it again.",
    caption: "Keyboard shortcuts",
    close: "Close",
    keys: [
      ["1, 2, 3, 4", "Lift from or drop on a peg"],
      ["Left, Right", "Move between pegs"],
      ["Enter, Space", "Lift or drop at the chosen peg"],
      ["Escape", "Put the lifted disk back"],
      ["U or Ctrl+Z", "Undo (free)"],
      ["Shift+Ctrl+Z", "Redo"],
      ["H", "Hint with a reason"],
      ["R", "Start over"],
      ["V", "Switch between 2D and 3D"],
      ["?", "These shortcuts"],
    ],
  },
  credit: {
    kind: "Desktop and browser game · Portfolio demonstration",
    built: (year) => `© ${year} RingWise. Built by `,
  },
};

/** Keeps a formula left to right inside Hebrew text, such as "2^4 - 1". */
const ltr = (text: string) => `\u2066${text}\u2069`;

/** Hebrew addresses the player in the plural, which is the usual gender neutral form. */
export const he: Messages = {
  disk: (number) => `דיסקית ${number}`,
  Disk: (number) => `דיסקית ${number}`,
  disks: (count) => (count === 1 ? "דיסקית אחת" : `${count} דיסקיות`),
  pegs: (count) => `${count} מוטות`,
  moves: (count) => (count === 1 ? "מהלך אחד" : `${count} מהלכים`),
  stars: (count, of) => `${count} מתוך ${of} כוכבים`,
  verdicts: {
    best: "מהלך מיטבי",
    detour: "עיקוף",
    undo: "ביטול",
    blocked: "לא מותר",
  },
  goal: "יעד",
  boot: {
    starting: "מפעיל את מנוע ה־Python",
    failed: "מנוע ה־Python של המשחק לא עלה",
    retry: "לנסות שוב",
  },
  bar: {
    home: "דף הבית",
    settings: "הגדרות",
    about: "אודות RingWise",
    menu: "תפריט",
    back: "חזרה לתפריט",
  },
  home: {
    title: ["מזיזים את המגדל.", "לומדים את התוכנית."],
    lede: "מגדלי האנוי, עם מאמן ששופט כל מהלך ומסביר למה המהלך הטוב ביותר הוא הטוב ביותר. פותרים ב־2D או ב־3D, ולומדים את הרקורסיה שמאחוריהם בשישה שיעורים קצרים.",
    start: "להתחיל לשחק",
    continue: (step) => `להמשיך: שלב ${step}`,
    nextLesson: "השיעור הבא",
    firstLesson: "השיעור הראשון",
    modes: "דרכים לשחק",
    climb: "הטיפוס",
    climbText: "עשרה שלבים, מ־3 דיסקיות עד 8, ואז ארבעה מוטות.",
    climbStatus: (solved, total, stars) =>
      `${solved} מתוך ${total} נפתרו, ${stars} כוכבים`,
    daily: "החידה היומית",
    dailyText: (disks, pegs, minimum) =>
      `לוח מעורבב חדש בכל יום. היום: ${disks} דיסקיות, ${pegs} מוטות, ${minimum} מהלכים.`,
    notSolved: "עוד לא נפתרה",
    puzzles: "חידות",
    puzzlesText: "לוחות שמתחילים באמצע משחק. מצאו את הדרך הקצרה ביותר הביתה.",
    solved: (count, total) => `${count} מתוך ${total} נפתרו`,
    academy: "האקדמיה",
    academyText: "שישה שיעורים קצרים על התוכנית שמאחורי החידה.",
    lessonsDone: (count, total) => `${count} מתוך ${total} שיעורים`,
    free: "משחק חופשי",
    freeText: "כל גודל: 1 עד 10 דיסקיות, שלושה או ארבעה מוטות.",
    chooseSize: "בחירת גודל",
  },
  lists: {
    climbText:
      "עשרה שלבים. כל שלב נפתח כשהשלב שלפניו נפתר. שלושה כוכבים ניתנים על פתרון במספר המהלכים הקטן ביותר, בלי רמז.",
    step: (number) => `שלב ${number}`,
    puzzlesText:
      "הלוחות האלה מתחילים באמצע משחק, והיעד יכול להיות כל מוט. המאמן יודע את הדרך הקצרה ביותר הביתה מכל מצב.",
    today: "היום",
    daily: "החידה היומית",
    set: "הסדרה",
    puzzle: (number) => `חידה ${number}`,
    academyText:
      "שישה שיעורים קצרים, מהכלל היחיד ועד הרקורסיה שמאחורי כל פתרון. בכל אחד יש משהו לקרוא, לוח לפתור ושאלה.",
    notStarted: "עוד לא התחיל",
    locked: "פתרו את השלב הקודם",
    best: (moves) => `שיא: ${moves}`,
    allPuzzles: "כל החידות",
    morePuzzles: "עוד חידות",
  },
  play: {
    trace: "המהלכים שלכם, בצבע לפי הכרעת המאמן",
    moves: "מהלכים",
    left: "נותרו",
    time: "זמן",
    // The usual Hebrew pair for undo and redo, short enough to fit on a phone beside the others.
    undo: "בטל",
    redo: "בצע שוב",
    hint: "רמז",
    show: "הראו לי",
    stop: "עצירה",
    restart: "מההתחלה",
    start: (peg, minimum) =>
      `העבירו את הערימה למוט ${peg}. המספר הקטן ביותר של מהלכים הוא ${minimum}.`,
    lessonStart: "תורכם. המאמן מגיב על כל מהלך.",
    noGame: (id) => `אין משחק ${id}.`,
    shortcuts: "קיצורי מקלדת",
    goal: (peg, minimum) => `יעד: מוט ${peg} · הכי מעט מהלכים: ${minimum}`,
    lifted: (disk) => `דיסקית ${disk} הורמה. בחרו לה מוט.`,
    putBack: "הוחזרה למקומה.",
    empty: (peg) => `מוט ${peg} ריק.`,
    moved: (disk, peg) => `דיסקית ${disk} למוט ${peg}.`,
    undone: (disk, peg) =>
      `בוטל: דיסקית ${disk} חזרה למוט ${peg}. ביטול מהלך הוא בחינם.`,
    redone: (disk, peg) => `בוצע מחדש: דיסקית ${disk} למוט ${peg}.`,
    startingOver: "מתחילים מחדש. הספירה חזרה לאפס.",
    stopped: "נעצר. המשיכו מכאן.",
    coachSolved: "המאמן פתר. התחילו מחדש כדי לנסות בעצמכם, וזה ייספר.",
    blocked: (disk, peg) => `חסום: דיסקית ${disk} למוט ${peg}`,
    mark: (disk, peg, verdict) => `דיסקית ${disk} למוט ${peg}, ${verdict}`,
    peg: (peg, goal, count, top, held) =>
      `מוט ${peg}${goal ? ", היעד" : ""}: ${count === 1 ? "דיסקית אחת" : `${count} דיסקיות`}` +
      `${top === null ? "" : `, דיסקית ${top} למעלה`}${held ? ", מורמת" : ""}`,
  },
  review: {
    legend: {
      best: "מיטבי",
      detour: "עיקוף",
      undo: "ביטול",
      blocked: "לא מותר",
    },
    outOf: "/ 100",
    parts: "איך הניקוד מחושב",
    trace: "כל המהלכים, בצבע לפי ההכרעה",
    move: (disk, peg) => `דיסקית ${disk} למוט ${peg}`,
    finePrint: "המהירות אף פעם לא נספרת. הניקוד שופט את המשחק הזה, לא אתכם.",
    perfect: "מושלם",
    solved: "נפתר",
    menu: "תפריט",
    again: "לשחק שוב",
  },
  lesson: {
    back: "חזרה",
    academy: "האקדמיה",
    of: (number, total) => `שיעור ${number} מתוך ${total}`,
    steps: "שלבים",
    nav: "שלבי השיעור",
    finish: "סיום",
    skip: "דילוג",
    next: "הבא",
    again: "שוב",
    moveOne: (from, to) => `להזיז את דיסקית 1 מ־${from} ל־${to}`,
    carry: (count, from, to) => `להעביר ${count} דיסקיות מ־${from} ל־${to}`,
    watchDone: (moves, disks) =>
      `סיום: ${moves} מהלכים, כלומר ${ltr(`2^${disks} - 1`)}.`,
    watchAt: (move, total) => `מהלך ${move} מתוך ${total}`,
    pause: "השהיה",
    done: "סיום",
    play: "הפעלה",
    openSteps: "השלבים הפתוחים של התוכנית",
    coachSolved: "המאמן פתר. התחילו מחדש ופתרו בעצמכם כדי להשלים את המשימה.",
    fewestDone: (moves) =>
      `נפתר ב־${moves} מהלכים, המספר הקטן ביותר. המשימה הושלמה.`,
    notFewest: (moves, minimum) =>
      `נפתר ב־${moves} מהלכים. המספר הקטן ביותר הוא ${minimum}: התחילו מחדש כדי לנסות, או המשיכו.`,
    taskDone: (moves) => `נפתר ב־${moves} מהלכים. המשימה הושלמה.`,
    right: "נכון. ",
    wrong: "לא בדיוק. ",
    tryAgain: "הסתכלו שוב על הכלל ונסו תשובה אחרת.",
    complete: "השיעור הושלם",
    starFinish: "כוכב אחד על סיום השיעור.",
    starQuestion: "כוכב אחד על תשובה נכונה לשאלה בפעם הראשונה.",
    noStarQuestion:
      "התשובה הראשונה הייתה שגויה, ולכן אין כוכב על השאלה. עשו את השיעור שוב כדי להרוויח אותו.",
    starFewest: "כוכב אחד על פתרון המשימה במספר המהלכים הקטן ביותר.",
    noStarFewest: "אין כוכב על המשימה: היא לא נפתרה במספר המהלכים הקטן ביותר.",
    following: (number, title) => `שיעור ${number}: ${title}`,
    toClimb: "לנסות את זה בטיפוס",
    all: "כל השיעורים",
  },
  settings: {
    title: "הגדרות",
    done: "סיום",
    view: "תצוגה",
    viewNote: "3D דורש WebGL",
    coach: "מאמן אחרי כל מהלך",
    coachNote: "אומר אם המהלך היה הטוב ביותר ולמה",
    showLeft: "הצגת המהלכים שנותרו",
    sound: "צליל",
    volume: "עוצמה",
    motion: "תנועה",
    system: "לפי המערכת",
    full: "מלאה",
    reduced: "מופחתת",
    language: "שפה",
    languageNote: "משחק פעיל יתחיל מחדש",
  },
  about: {
    title: "אודות RingWise",
    text: "מגדלי האנוי עם מאמן שמסביר כל מהלך, ואקדמיה שמלמדת את התוכנית שמאחוריהם.",
    source: "קוד המקור ב־GitHub",
    close: "סגירה",
  },
  free: {
    title: "משחק חופשי",
    disks: "דיסקיות",
    pegs: "מוטות",
    fourPegs: (most) => `עם ארבעה מוטות אפשר עד ${most} דיסקיות.`,
    cancel: "ביטול",
    play: "לשחק",
  },
  help: {
    title: "איך מזיזים",
    text: "לחצו על מוט כדי להרים את הדיסקית העליונה שלו, ואז לחצו על המקום שאליו היא צריכה להגיע. אפשר גם לגרור דיסקית, או להקיש בטלפון. ב־3D גוררים את הרקע כדי לסובב את הלוח, ולחיצה כפולה מחזירה אותו לחזית.",
    caption: "קיצורי מקלדת",
    close: "סגירה",
    keys: [
      ["1, 2, 3, 4", "הרמה ממוט או הנחה עליו"],
      ["חץ שמאלה, חץ ימינה", "מעבר בין מוטות"],
      ["Enter, Space", "הרמה או הנחה במוט שנבחר"],
      ["Escape", "החזרת הדיסקית המורמת"],
      ["U או Ctrl+Z", "ביטול מהלך (בחינם)"],
      ["Shift+Ctrl+Z", "ביצוע מחדש"],
      ["H", "רמז עם הסבר"],
      ["R", "התחלה מחדש"],
      ["V", "מעבר בין 2D ל־3D"],
      ["?", "הקיצורים האלה"],
    ],
  },
  credit: {
    kind: "משחק למחשב ולדפדפן · הדגמה לתיק עבודות",
    built: (year) => `© ${year} RingWise. נבנה על ידי `,
  },
};

export const MESSAGES: Record<Lang, Messages> = { en, he };

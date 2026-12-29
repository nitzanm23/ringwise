"""Everything the engine writes for a player, in English and Hebrew.

The coach's reasons, the review, the names of games, and the tour are put together from these
templates, so the rules stay in one place and each language only says them its own way. A
template names its values in braces. Both languages get the same values, and a test checks
that every template in one language has a partner in the other that uses only those values.

Hebrew addresses the player in the plural, the usual gender neutral form. Pegs keep the letters
the board shows (A to D). Formulas are wrapped in left to right isolates, so their numbers and
signs keep their order inside a Hebrew sentence. The lessons, which are longer, are in
lessons_he.py.
"""

from __future__ import annotations

from typing import Literal

Language = Literal["en", "he"]
LANGUAGES: tuple[Language, ...] = ("en", "he")

# Keeps a formula left to right inside Hebrew text.
LTR, END = "\u2066", "\u2069"


def language(value: object) -> Language:
    """A language the engine writes in, or English for anything else."""
    return "he" if value == "he" else "en"


# A counted noun: the form for one, and the form for any other count with {n} in it.
NOUNS: dict[Language, dict[str, tuple[str, str]]] = {
    "en": {
        "move": ("1 move", "{n} moves"),
        "hint": ("1 hint", "{n} hints"),
        "undo": ("1 undo", "{n} undos"),
        "try": ("1 try", "{n} tries"),
        # The same counts, for sentences where Hebrew counts times rather than moves or tries.
        "move_times": ("1 move", "{n} moves"),
        "try_times": ("1 try", "{n} tries"),
        "disk": ("1 disk", "{n} disks"),
        "peg": ("1 peg", "{n} pegs"),
    },
    "he": {
        "move": ("מהלך אחד", "{n} מהלכים"),
        "hint": ("רמז אחד", "{n} רמזים"),
        "undo": ("ביטול אחד", "{n} ביטולים"),
        "try": ("ניסיון אחד", "{n} ניסיונות"),
        "move_times": ("פעם אחת", "{n} פעמים"),
        "try_times": ("פעם אחת", "{n} פעמים"),
        "disk": ("דיסקית אחת", "{n} דיסקיות"),
        "peg": ("מוט אחד", "{n} מוטות"),
    },
}

TEXT: dict[Language, dict[str, str]] = {
    "en": {
        # --- Board ---
        "disk": "disk {number}",
        # --- Coach: hints ---
        "plan": "{disk} to {peg}",
        "plan_four": "{left} moves left",
        "free": "{Disk} is free and peg {peg} has room for it. Move it there.",
        "wait_one": "smaller disk waits",
        "wait_many": "{count} smaller disks wait",
        "chain": (
            "{Disk} has to reach peg {peg}, so the {waiting} on peg {spare} first. "
            "Next: {next} to peg {next_peg}."
        ),
        "four": (
            "{Disk} to peg {peg} keeps you on a shortest route. With four pegs, park a few small "
            "disks on a spare peg, so the rest can travel with three."
        ),
        # --- Coach: verdicts ---
        "empty": "Peg {peg} is empty.",
        "smaller": "{Disk} can't go on {below}, which is smaller.",
        "solved": "Solved in the fewest moves from here.",
        "home": "The largest disk is home. What is left is the same puzzle with one disk fewer.",
        "best": "Best move. {left} to go.",
        "takeback": "That takes back your last move, which costs two moves. Undo is free.",
        "detour": "That adds {added}. The best move was {disk} to peg {peg}.",
        # --- Review: the score ---
        "part_solved": "Solved",
        "rule_solved": "30 for reaching the goal",
        "part_efficiency": "Efficiency",
        "rule_efficiency": "40 × fewest moves ÷ your moves ({minimum} ÷ {moves})",
        "part_placing": "Clean placing",
        "rule_placing": "20 × moves ÷ (moves + blocked tries) ({blocked} blocked)",
        "part_own": "On your own",
        "rule_own": "10 ÷ (1 + hints + undos) ({hints}, {undos})",
        # --- Review: the headline ---
        "not_solved": "Not solved yet. The review covers the moves so far.",
        "perfect": "A perfect solve: {moves}, the fewest possible.",
        "fewest": "Solved in the fewest moves, {count}, with {hints}.",
        "more": "Solved in {count} moves, {extra} more than the fewest ({minimum}).",
        # --- Review: the notes ---
        "first_detour": (
            "The first detour was move {number}, {disk} to peg {peg}. It added {added}."
        ),
        "reversals": (
            "{moves} took back the move before. Undo does the same for free, and keeps the "
            "count honest."
        ),
        "costliest": (
            "The costliest move was {disk} to peg {peg}, which added {extra}. Before a big disk "
            "moves, check where the smaller ones must wait."
        ),
        "blocked": (
            "{tries} put a disk on a smaller one. Look at the top disk of the destination before "
            "you drop."
        ),
        "hints": (
            "Hints are there to learn from. Next time, say the next move to yourself before you "
            "ask."
        ),
        "next_bigger": "Next step: try {disks} disks. It takes {moves} moves.",
        "next_puzzle": "Next step: try a puzzle that starts in the middle of a game.",
        "mostly_short": "Most moves were on a shortest route. Aim for no detours next time.",
        # --- Games ---
        "climb": "Step {number}: {disks}, {pegs}",
        "free_play": "Free play: {disks}, {pegs}",
        "puzzle": "Puzzle {number}",
        "daily": "Daily puzzle, {day}",
        "lesson_task": "Lesson task",
        # --- The tour ---
        "tour_solved": "Solved in {fewest} moves, the fewest possible. Now back the other way.",
        # --- Errors a player can meet ---
        "closed": "This game is closed. Open it again from the menu.",
    },
    "he": {
        # --- Board ---
        "disk": "דיסקית {number}",
        # --- Coach: hints ---
        "plan": "{disk} למוט {peg}",
        "plan_four": "נותרו {left} מהלכים",
        "free": "{disk} פנויה, ובמוט {peg} יש לה מקום. הזיזו אותה לשם.",
        "wait_one": "הדיסקית הקטנה ממנה מחכה",
        "wait_many": "{count} הדיסקיות הקטנות ממנה מחכות",
        "chain": (
            "{disk} צריכה להגיע למוט {peg}, ולכן קודם {waiting} על מוט {spare}. "
            "הבא בתור: {next} למוט {next_peg}."
        ),
        "four": (
            "{disk} למוט {peg} שומרת אתכם על מסלול קצר ביותר. עם ארבעה מוטות, החנו כמה "
            "דיסקיות קטנות על מוט פנוי, כדי שהשאר יעברו עם שלושה."
        ),
        # --- Coach: verdicts ---
        "empty": "מוט {peg} ריק.",
        "smaller": "{disk} לא יכולה לעלות על {below}, שקטנה ממנה.",
        "solved": "נפתר במספר המהלכים הקטן ביותר מכאן.",
        "home": "הדיסקית הגדולה ביותר הגיעה הביתה. מה שנשאר הוא אותה חידה עם דיסקית אחת פחות.",
        "best": "מהלך מיטבי. נותרו {left}.",
        "takeback": "המהלך הזה מבטל את המהלך הקודם, וזה עולה שני מהלכים. ביטול מהלך הוא בחינם.",
        "detour": "המהלך הזה מוסיף {added}. המהלך הטוב ביותר היה {disk} למוט {peg}.",
        # --- Review: the score ---
        "part_solved": "פתרון",
        "rule_solved": "30 על הגעה ליעד",
        "part_efficiency": "יעילות",
        "rule_efficiency": (
            f"40 × מינימום המהלכים ÷ המהלכים שלכם ({LTR}{{minimum}} ÷ {{moves}}{END})"
        ),
        "part_placing": "הנחה נקייה",
        "rule_placing": "20 × מהלכים ÷ (מהלכים + ניסיונות חסומים) ({blocked} חסומים)",
        "part_own": "בכוחות עצמכם",
        "rule_own": "10 ÷ (1 + רמזים + ביטולים) ({hints}, {undos})",
        # --- Review: the headline ---
        "not_solved": "עוד לא נפתר. הסיכום מתייחס למהלכים עד עכשיו.",
        "perfect": "פתרון מושלם: {moves}, המספר הקטן ביותר האפשרי.",
        "fewest": "נפתר במספר המהלכים הקטן ביותר, {count}, עם {hints}.",
        "more": "נפתר ב־{count} מהלכים, {extra} יותר מהמספר הקטן ביותר ({minimum}).",
        # --- Review: the notes ---
        "first_detour": ("העיקוף הראשון היה במהלך {number}, {disk} למוט {peg}. הוא הוסיף {added}."),
        "reversals": (
            "{moves} עשיתם מהלך שמבטל את המהלך הקודם. ביטול מהלך עושה את אותו הדבר בחינם, "
            "ושומר על ספירה הוגנת."
        ),
        "costliest": (
            "המהלך היקר ביותר היה {disk} למוט {peg}, שהוסיף {extra} מהלכים. לפני שדיסקית "
            "גדולה זזה, בדקו איפה הקטנות ממנה צריכות לחכות."
        ),
        "blocked": (
            "{tries} ניסיתם להניח דיסקית על דיסקית קטנה ממנה. הסתכלו על הדיסקית העליונה במוט היעד "
            "לפני שאתם מניחים."
        ),
        "hints": "הרמזים נועדו ללמוד מהם. בפעם הבאה, אמרו לעצמכם את המהלך הבא לפני שאתם שואלים.",
        "next_bigger": "הצעד הבא: נסו {disks} דיסקיות. זה לוקח {moves} מהלכים.",
        "next_puzzle": "הצעד הבא: נסו חידה שמתחילה באמצע משחק.",
        "mostly_short": "רוב המהלכים היו על מסלול קצר ביותר. בפעם הבאה, שאפו לאפס עיקופים.",
        # --- Games ---
        "climb": "שלב {number}: {disks}, {pegs}",
        "free_play": "משחק חופשי: {disks}, {pegs}",
        "puzzle": "חידה {number}",
        "daily": "החידה היומית, {day}",
        "lesson_task": "משימת שיעור",
        # --- The tour ---
        "tour_solved": "נפתר ב־{fewest} מהלכים, המספר הקטן ביותר האפשרי. ועכשיו בחזרה.",
        # --- Errors a player can meet ---
        "closed": "המשחק הזה נסגר. פתחו אותו שוב מהתפריט.",
    },
}


def say(lang: Language, key: str, **values: object) -> str:
    """A template in a language, filled in with its values."""
    return TEXT[lang][key].format(**values)


# Hebrew writes a small count before "the" and a feminine noun in words: "שלוש הדיסקיות".
CONSTRUCT_HE = {
    2: "שתי",
    3: "שלוש",
    4: "ארבע",
    5: "חמש",
    6: "שש",
    7: "שבע",
    8: "שמונה",
    9: "תשע",
}


def all_of(lang: Language, count: int) -> str:
    """A count that goes before "the" and a plural noun, as in "the 3 smaller disks"."""
    return CONSTRUCT_HE.get(count, str(count)) if lang == "he" else str(count)


def counted(lang: Language, count: int, noun: str) -> str:
    """A count with its noun: "1 move" and "3 moves", or "מהלך אחד" and "3 מהלכים"."""
    one, other = NOUNS[lang][noun]
    # Hebrew has its own word for twice.
    if lang == "he" and count == 2 and noun.endswith("_times"):
        return "פעמיים"
    return one if count == 1 else other.format(n=count)

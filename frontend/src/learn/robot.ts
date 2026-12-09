import type { Localized } from "../examples/types";

/**
 * Robot maze: the student writes Python (move(), turn_left(), turn_right(), front_is_clear(),
 * right_is_clear(), left_is_clear(), at_goal()) to walk the robot to the flag.
 *
 * Grid: "#" wall, "." floor, "R" robot start, "G" goal. The robot program runs in the
 * normal Python runner; every action is printed as a hidden marker line that the page
 * turns into animation.
 */
export type Dir = "E" | "S" | "W" | "N";

export interface RobotLevel {
  id: number;
  grid: string[];
  dir: Dir;
  title: Localized;
  goal: Localized;
  /** Commands to introduce in this level. */
  commands: string[];
  starter: string;
  /** Lines of code (not counting blank lines and comments) for 3 stars. */
  best: number;
  solution: string;
}

export const MARK = "\u0001";
export const MAX_ACTIONS = 500;

export const ROBOT_LEVELS: RobotLevel[] = [
  {
    id: 1,
    grid: ["#######", "#R...G#", "#######"],
    dir: "E",
    title: { en: "First steps", te: "మొదటి అడుగులు", hi: "पहले कदम", ur: "پہلے قدم" },
    goal: {
      en: "Each move() takes one step forward. Reach the flag!",
      te: "ప్రతి move() ఒక అడుగు ముందుకు. జెండా దగ్గరకు చేరండి!",
      hi: "हर move() एक कदम आगे। झंडे तक पहुँचो!",
      ur: "ہر move() ایک قدم آگے۔ جھنڈے تک پہنچیں!",
    },
    commands: ["move()"],
    starter: "move()\n",
    best: 4,
    solution: "move()\nmove()\nmove()\nmove()\n",
  },
  {
    id: 2,
    grid: ["######", "#R..##", "###.##", "###G##", "######"],
    dir: "E",
    title: { en: "Turn the corner", te: "మూల తిరగండి", hi: "मोड़ पर मुड़ो", ur: "موڑ پر مڑیں" },
    goal: {
      en: "turn_right() turns the robot without moving. Go round the corner.",
      te: "turn_right() కదలకుండా రోబోను తిప్పుతుంది. మూల తిరిగి వెళ్ళండి.",
      hi: "turn_right() बिना चले रोबोट को घुमाता है। मोड़ से होकर जाओ।",
      ur: "turn_right() بغیر چلے روبوٹ کو گھماتا ہے۔ موڑ سے ہو کر جائیں۔",
    },
    commands: ["move()", "turn_right()", "turn_left()"],
    starter: "move()\nmove()\n",
    best: 5,
    solution: "move()\nmove()\nturn_right()\nmove()\nmove()\n",
  },
  {
    id: 3,
    grid: ["###########", "#R.......G#", "###########"],
    dir: "E",
    title: { en: "A long road", te: "పొడవైన దారి", hi: "लंबी सड़क", ur: "لمبی سڑک" },
    goal: {
      en: "8 steps! Use a for loop instead of writing move() 8 times.",
      te: "8 అడుగులు! move() ను 8 సార్లు రాయకుండా for లూప్ వాడండి.",
      hi: "8 कदम! move() 8 बार लिखने की जगह for लूप लगाओ।",
      ur: "8 قدم! move() 8 بار لکھنے کی بجائے for لوپ لگائیں۔",
    },
    commands: ["for i in range(8):"],
    starter: "for i in range(1):\n    move()\n",
    best: 2,
    solution: "for i in range(8):\n    move()\n",
  },
  {
    id: 4,
    grid: ["########", "#R######", "#..#####", "##..####", "###..###", "####.G##", "########"],
    dir: "E",
    title: { en: "Stairs down", te: "కిందికి మెట్లు", hi: "नीचे की सीढ़ियाँ", ur: "نیچے کی سیڑھیاں" },
    goal: {
      en: "The same 4 commands repeat. Put them inside a loop.",
      te: "అవే 4 కమాండ్‌లు పునరావృతం అవుతాయి. వాటిని లూప్‌లో పెట్టండి.",
      hi: "वही 4 कमांड दोहराते हैं। उन्हें लूप के अंदर रखो।",
      ur: "وہی 4 کمانڈ دہراتی ہیں۔ انہیں لوپ کے اندر رکھیں۔",
    },
    commands: ["turn_right()", "move()", "turn_left()", "for"],
    starter: "turn_right()\nmove()\nturn_left()\nmove()\n",
    best: 5,
    solution: "for i in range(4):\n    turn_right()\n    move()\n    turn_left()\n    move()\n",
  },
  {
    id: 5,
    grid: ["#########", "#R......#", "#######.#", "#G......#", "#########"],
    dir: "E",
    title: { en: "Walk until the wall", te: "గోడ వరకు నడవండి", hi: "दीवार तक चलो", ur: "دیوار تک چلیں" },
    goal: {
      en: "while front_is_clear(): keeps moving until a wall is in front.",
      te: "while front_is_clear(): ముందు గోడ వచ్చేవరకు కదులుతూనే ఉంటుంది.",
      hi: "while front_is_clear(): सामने दीवार आने तक चलता रहता है।",
      ur: "while front_is_clear(): سامنے دیوار آنے تک چلتا رہتا ہے۔",
    },
    commands: ["while front_is_clear():", "move()", "turn_right()"],
    starter: "while front_is_clear():\n    move()\n",
    best: 8,
    solution: "while front_is_clear():\n    move()\nturn_right()\nmove()\nmove()\nturn_right()\nwhile front_is_clear():\n    move()\n",
  },
  {
    id: 6,
    grid: ["########", "#G#R...#", "#.####.#", "#......#", "########"],
    dir: "E",
    title: { en: "Find the way", te: "దారి కనుక్కోండి", hi: "रास्ता खोजो", ur: "راستہ ڈھونڈیں" },
    goal: {
      en: "Use while not at_goal(): with if / else — move if you can, else turn right.",
      te: "while not at_goal(): ను if / else తో వాడండి — వీలైతే కదలండి, లేకపోతే కుడివైపు తిరగండి.",
      hi: "while not at_goal(): के साथ if / else — चल सको तो चलो, नहीं तो दाएँ मुड़ो।",
      ur: "while not at_goal(): کے ساتھ if / else — چل سکیں تو چلیں، ورنہ دائیں مڑیں۔",
    },
    commands: ["while not at_goal():", "if front_is_clear():", "else:"],
    starter: "while not at_goal():\n    move()\n",
    best: 5,
    solution: "while not at_goal():\n    if front_is_clear():\n        move()\n    else:\n        turn_right()\n",
  },
  {
    id: 7,
    grid: ["#######", "####.G#", "###..##", "##..###", "#..####", "#R#####", "#######"],
    dir: "E",
    title: { en: "Make a function", te: "ఫంక్షన్ తయారు చేయండి", hi: "फ़ंक्शन बनाओ", ur: "فنکشن بنائیں" },
    goal: {
      en: "Teach the robot a new word: def step(): climbs one stair. Then use step() 4 times.",
      te: "రోబోకు కొత్త పదం నేర్పండి: def step(): ఒక మెట్టు ఎక్కుతుంది. తర్వాత step() ను 4 సార్లు వాడండి.",
      hi: "रोबोट को नया शब्द सिखाओ: def step(): एक सीढ़ी चढ़ता है। फिर step() 4 बार लगाओ।",
      ur: "روبوٹ کو نیا لفظ سکھائیں: def step(): ایک سیڑھی چڑھتا ہے۔ پھر step() 4 بار لگائیں۔",
    },
    commands: ["def step():", "turn_left()", "turn_right()"],
    starter: "def step():\n    turn_left()\n    move()\n    # finish the step\n\nstep()\n",
    best: 7,
    solution: "def step():\n    turn_left()\n    move()\n    turn_right()\n    move()\n\nfor i in range(4):\n    step()\n",
  },
  {
    id: 8,
    grid: ["#########", "#R#.....#", "#.#.###.#", "#...#G..#", "#########"],
    dir: "S",
    title: { en: "The real maze", te: "అసలైన చిక్కుదారి", hi: "असली भूलभुलैया", ur: "اصلی بھول بھلیاں" },
    goal: {
      en: "Keep a hand on the right wall: if right_is_clear() turn right and move, elif front is clear move, else turn left.",
      te: "కుడి గోడను పట్టుకుని నడవండి: right_is_clear() అయితే కుడికి తిరిగి కదలండి, ముందు ఖాళీ అయితే కదలండి, లేకపోతే ఎడమకు తిరగండి.",
      hi: "दाईं दीवार पर हाथ रखो: right_is_clear() हो तो दाएँ मुड़कर चलो, सामने खाली हो तो चलो, नहीं तो बाएँ मुड़ो।",
      ur: "دائیں دیوار پر ہاتھ رکھیں: right_is_clear() ہو تو دائیں مڑ کر چلیں، سامنے خالی ہو تو چلیں، ورنہ بائیں مڑیں۔",
    },
    commands: ["right_is_clear()", "left_is_clear()", "elif"],
    starter: "while not at_goal():\n    if right_is_clear():\n        turn_right()\n        move()\n",
    best: 8,
    solution:
      "while not at_goal():\n    if right_is_clear():\n        turn_right()\n        move()\n    elif front_is_clear():\n        move()\n    else:\n        turn_left()\n",
  },
];

const DIRS: Dir[] = ["E", "S", "W", "N"];
export const STEP: Record<Dir, [number, number]> = { E: [0, 1], S: [1, 0], W: [0, -1], N: [-1, 0] };

export interface RobotState {
  r: number;
  c: number;
  dir: Dir;
}

export function startOf(level: RobotLevel): RobotState {
  for (let r = 0; r < level.grid.length; r++) {
    const c = level.grid[r].indexOf("R");
    if (c >= 0) return { r, c, dir: level.dir };
  }
  throw new Error(`level ${level.id} has no robot`);
}

export function goalOf(level: RobotLevel): { r: number; c: number } {
  for (let r = 0; r < level.grid.length; r++) {
    const c = level.grid[r].indexOf("G");
    if (c >= 0) return { r, c };
  }
  throw new Error(`level ${level.id} has no goal`);
}

export type RobotAction = "move" | "left" | "right" | "crash";

/** Apply one action (for the animation). The Python side already checked walls. */
export function applyAction(s: RobotState, a: RobotAction): RobotState {
  const i = DIRS.indexOf(s.dir);
  if (a === "left") return { ...s, dir: DIRS[(i + 3) % 4] };
  if (a === "right") return { ...s, dir: DIRS[(i + 1) % 4] };
  if (a === "move") {
    const [dr, dc] = STEP[s.dir];
    return { ...s, r: s.r + dr, c: s.c + dc };
  }
  return s;
}

/** Lines that count for stars: not blank, not comments. */
export function codeLines(code: string): number {
  return code.split("\n").filter((l) => l.trim() && !l.trim().startsWith("#")).length;
}

/** The Python that defines the robot commands for one level (runs before the student's code). */
export function robotModule(level: RobotLevel): string {
  const s = startOf(level);
  return `import sys
_grid = ${JSON.stringify(level.grid)}
_r, _c, _d = ${s.r}, ${s.c}, ${DIRS.indexOf(level.dir)}
_steps = [0]
_looks = [0]
_DIRS = [(0, 1), (1, 0), (0, -1), (-1, 0)]

class RobotCrash(Exception):
    pass

def _look():
    # Asking about walls many times without moving means the program is stuck in a loop.
    _looks[0] += 1
    if _looks[0] > 2000:
        raise RobotCrash("stuck")

def _emit(a):
    _looks[0] = 0
    _steps[0] += 1
    if _steps[0] > ${MAX_ACTIONS}:
        raise RobotCrash("too many steps")
    sys.stdout.write(${JSON.stringify(MARK)} + a + "\\n")

def _free(d):
    dr, dc = _DIRS[d % 4]
    return _grid[_r + dr][_c + dc] != "#"

def move():
    """Take one step forward."""
    global _r, _c
    if not _free(_d):
        _emit("crash")
        raise RobotCrash("wall")
    dr, dc = _DIRS[_d]
    _r, _c = _r + dr, _c + dc
    _emit("move")

def turn_left():
    """Turn left without moving."""
    global _d
    _d = (_d + 3) % 4
    _emit("left")

def turn_right():
    """Turn right without moving."""
    global _d
    _d = (_d + 1) % 4
    _emit("right")

def front_is_clear():
    _look()
    return _free(_d)

def right_is_clear():
    _look()
    return _free(_d + 1)

def left_is_clear():
    _look()
    return _free(_d + 3)

def at_goal():
    _look()
    return _grid[_r][_c] == "G"
`;
}

/** One line put before the student's code, so their line numbers only shift by one. */
export function robotPrelude(level: RobotLevel): string {
  return `exec(compile(${JSON.stringify(robotModule(level))}, "robot.py", "exec"))\n`;
}

export const PRELUDE_LINES = 1;

"""Kalam turtle: a small browser version of Python's `turtle` module.

It keeps the same function names students learn in class (forward, left,
circle, color, begin_fill, ...). Instead of opening a window it sends simple
drawing operations to the web page, which animates them on a canvas.
"""
import json as _json
import math as _math

import kalam_bridge as _bridge

__all__ = []  # filled at the bottom

_COLOR_MODE = [1.0]

# Kalam characters for block coding (drawn by the web page). A turtle made with
# one of these shapes behaves like a stage character: it waits while it moves,
# so speech, waits and glides stay in step with what learners see.
_COSTUMES = {
    "robo": ["robo", "robo-wave", "robo-jump"],
    "rocket": ["rocket", "rocket-fly"],
    "ball": ["ball"],
    "dino": ["dino", "dino-step"],
    "fish": ["fish", "fish-swim"],
    "butterfly": ["butterfly", "butterfly-flap"],
}
_RAINBOW = ["red", "orange", "gold", "limegreen", "deepskyblue", "royalblue", "mediumpurple", "hotpink"]
_SOUNDS = {"pop": 0.15, "boing": 0.45, "laser": 0.35, "drum": 0.2, "coin": 0.3, "win": 0.9, "magic": 0.8}
_COSTUME_GROUP = {c: g for g in _COSTUMES.values() for c in g}
_PX_PER_SEC = [0, 120, 180, 240, 360, 480, 660, 900, 1320, 2040, 3600]
_EDGE = 300.0
_next_id = [0]
_screen = [None]
_default = [None]


class Terminator(Exception):
    pass


class TurtleGraphicsError(Exception):
    pass


def _emit(op):
    _bridge.turtle(_json.dumps(op, separators=(",", ":")))


def _r(v):
    return round(float(v), 2)


def _color_to_css(args):
    """Accept 'red', '#ff0000', (255, 0, 0), (1.0, 0, 0) or r, g, b."""
    if len(args) == 1:
        args = args[0]
        if isinstance(args, str):
            return args.strip()
    if isinstance(args, (tuple, list)) and len(args) == 3:
        r, g, b = args
        if _COLOR_MODE[0] == 1.0:
            if not all(0 <= float(x) <= 1.0 for x in (r, g, b)):
                raise TurtleGraphicsError(
                    "bad color sequence: %r (use numbers from 0 to 1, or call colormode(255))" % (tuple(args),)
                )
            r, g, b = (round(float(x) * 255) for x in (r, g, b))
        else:
            if not all(0 <= float(x) <= 255 for x in (r, g, b)):
                raise TurtleGraphicsError("bad color sequence: %r" % (tuple(args),))
        return "rgb(%d,%d,%d)" % (int(r), int(g), int(b))
    raise TurtleGraphicsError("bad color arguments: %r" % (args,))


class Screen:
    """There is one shared screen, like in standard turtle."""

    def __new__(cls):
        if _screen[0] is None:
            s = object.__new__(cls)
            s._bg = "white"
            _screen[0] = s
        return _screen[0]

    def bgcolor(self, *args):
        if not args:
            return self._bg
        self._bg = _color_to_css(args)
        _emit({"o": "bg", "c": self._bg})

    def colormode(self, cmode=None):
        if cmode is None:
            return 255 if _COLOR_MODE[0] == 255 else 1.0
        if cmode not in (1, 1.0, 255):
            raise TurtleGraphicsError("colormode must be 1.0 or 255")
        _COLOR_MODE[0] = 255 if cmode == 255 else 1.0

    def celebrate(self):
        """Kalam extra: a burst of confetti on the stage."""
        _emit({"o": "party"})

    def backdrop(self, name="plain"):
        """Kalam extra: switch the stage picture (plain, grid, sky, space, grass)."""
        _emit({"o": "scene", "c": str(name)})

    # Window/event functions are accepted so classroom programs still run.
    def title(self, *a, **k):
        pass

    def setup(self, *a, **k):
        pass

    def screensize(self, *a, **k):
        pass

    def tracer(self, *a, **k):
        pass

    def update(self):
        pass

    def delay(self, *a, **k):
        pass

    def mode(self, m=None):
        return "standard"

    def listen(self, *a, **k):
        pass

    def onkey(self, *a, **k):
        pass

    onkeypress = onkey
    onkeyrelease = onkey

    def onclick(self, *a, **k):
        pass

    onscreenclick = onclick

    def ontimer(self, *a, **k):
        pass

    def done(self):
        pass

    mainloop = done
    exitonclick = done
    bye = done

    def clear(self):
        for t in list(_all_turtles):
            t.clear()

    clearscreen = clear

    def reset(self):
        for t in list(_all_turtles):
            t.reset()

    resetscreen = reset

    def turtles(self):
        return list(_all_turtles)

    def window_width(self):
        return 600

    def window_height(self):
        return 600

    def getcanvas(self):
        return None


_all_turtles = []


class Turtle:
    def __init__(self, shape="classic", visible=True):
        Screen()
        _next_id[0] += 1
        self._id = _next_id[0]
        self._shape = shape
        self._x = 0.0
        self._y = 0.0
        self._heading = 0.0
        self._pendown = True
        self._pencolor = "black"
        self._fillcolor = "black"
        self._width = 1.0
        self._speed = 3
        self._visible = visible
        self._filling = False
        self._fill_points = []
        self._fill_lines = []
        self._size = 100.0
        self._effects = {"colour": 0.0, "ghost": 0.0}
        self._rainbow = -1
        self._debt = 0.0
        self._sync = str(shape) in _COSTUME_GROUP
        _all_turtles.append(self)
        self._look()
        if self._sync:
            # Like a stage character: starts with the pen up and a thicker pen.
            self._pendown = False
            self._width = 3.0
            self.speed(6)
        if not visible:
            _emit({"o": "vis", "t": self._id, "v": False})

    # ---- internal helpers ----
    def _look(self):
        _emit({"o": "look", "t": self._id, "pc": self._pencolor, "fc": self._fillcolor, "sh": self._shape})

    def _goto(self, x, y, ms=None):
        x, y = float(x), float(y)
        if self._pendown:
            op = {"o": "line", "t": self._id, "a": [_r(self._x), _r(self._y), _r(x), _r(y)],
                  "c": self._pencolor, "w": self._width}
            if ms is not None:
                op["d"] = ms
            if self._filling:
                self._fill_lines.append(op)
            _emit(op)
        else:
            op = {"o": "move", "t": self._id, "a": [_r(x), _r(y)]}
            if ms is not None:
                op["d"] = ms
            _emit(op)
        if self._sync and ms is None and self._speed:
            self._wait(_math.hypot(x - self._x, y - self._y) / _PX_PER_SEC[self._speed])
        self._x, self._y = x, y
        if self._filling:
            self._fill_points.append([_r(x), _r(y)])

    def _set_heading(self, h):
        self._heading = float(h) % 360.0
        _emit({"o": "turn", "t": self._id, "h": _r(self._heading)})

    def _wait(self, secs, now=False):
        """Characters wait while they move (sleeps are grouped to keep it cheap)."""
        self._debt += secs
        if self._debt >= 0.03 or (now and self._debt > 0):
            import time

            time.sleep(self._debt)
            self._debt = 0.0

    # ---- Kalam extras for stage characters ----
    def say(self, text="", secs=None, _kind="say"):
        """Show a speech bubble. With secs, wait and then hide it."""
        self._wait(0, now=True)
        _emit({"o": "say", "t": self._id, "x": str(text), "k": _kind})
        if secs is not None:
            self._wait(max(float(secs), 0), now=True)
            _emit({"o": "say", "t": self._id, "x": "", "k": _kind})

    def think(self, text="", secs=None):
        self.say(text, secs, "think")

    def glide(self, secs, x, y):
        """Slide smoothly to (x, y) in secs seconds."""
        secs = max(float(secs), 0)
        self._wait(0, now=True)
        self._goto(x, y, ms=int(secs * 1000))
        self._wait(secs, now=True)

    def next_costume(self):
        group = _COSTUME_GROUP.get(self._shape, [self._shape])
        self.shape(group[(group.index(self._shape) + 1) % len(group)] if self._shape in group else group[0])

    def set_size(self, percent):
        self._size = max(float(percent), 5.0)
        _emit({"o": "size", "t": self._id, "v": _r(self._size)})

    def change_size(self, by):
        self.set_size(self._size + float(by))

    def size(self):
        return self._size

    def set_effect(self, effect, value):
        """Kalam extra: "colour" shifts the character's colours, "ghost" fades it (0 to 100)."""
        effect = "colour" if str(effect).startswith("col") else "ghost"
        value = float(value)
        if effect == "ghost":
            value = max(0.0, min(100.0, value))
        self._effects[effect] = value
        _emit({"o": "fx", "t": self._id, "c": _r(self._effects["colour"]), "g": _r(self._effects["ghost"])})

    def change_effect(self, effect, by):
        effect = "colour" if str(effect).startswith("col") else "ghost"
        self.set_effect(effect, self._effects[effect] + float(by))

    def clear_effects(self):
        self._effects = {"colour": 0.0, "ghost": 0.0}
        _emit({"o": "fx", "t": self._id, "c": 0, "g": 0})

    def rainbow(self):
        """Kalam extra: switch the pen to the next colour of the rainbow."""
        self._rainbow = (self._rainbow + 1) % len(_RAINBOW)
        self.color(_RAINBOW[self._rainbow])

    def random_position(self):
        import random

        edge = _EDGE - 40.0 * self._size / 100.0
        self._goto(random.uniform(-edge, edge), random.uniform(-edge, edge))

    def play_note(self, note=60, beats=0.5):
        """Kalam extra: play a musical note (60 is middle C) and wait while it plays."""
        secs = max(float(beats), 0) * 0.5
        self._wait(0, now=True)
        _emit({"o": "note", "n": _r(note), "d": int(secs * 1000)})
        self._wait(secs, now=True)

    def start_sound(self, name="pop"):
        """Kalam extra: start a sound effect and carry on straight away."""
        self._wait(0, now=True)
        _emit({"o": "sfx", "x": str(name)})

    def play_sound(self, name="pop"):
        """Kalam extra: play a sound effect and wait until it ends."""
        self.start_sound(name)
        self._wait(_SOUNDS.get(str(name), 0.3), now=True)

    def bounce(self):
        """If touching the edge of the stage, turn around (like a ball)."""
        edge = _EDGE - 40.0 * self._size / 100.0
        x, y, h = self._x, self._y, self._heading
        if abs(x) > edge:
            h = 180.0 - h
            x = max(-edge, min(edge, x))
        if abs(y) > edge:
            h = -h
            y = max(-edge, min(edge, y))
        if h != self._heading:
            if (x, y) != (self._x, self._y):
                pen, self._pendown = self._pendown, False
                self._goto(x, y)
                self._pendown = pen
            self._set_heading(h)

    # ---- movement ----
    def forward(self, distance):
        rad = _math.radians(self._heading)
        d = float(distance)
        self._goto(self._x + d * _math.cos(rad), self._y + d * _math.sin(rad))

    fd = forward

    def backward(self, distance):
        self.forward(-float(distance))

    back = bk = backward

    def left(self, angle):
        self._set_heading(self._heading + float(angle))

    lt = left

    def right(self, angle):
        self._set_heading(self._heading - float(angle))

    rt = right

    def goto(self, x, y=None):
        if y is None:
            x, y = x
        self._goto(x, y)

    setpos = setposition = goto

    def setx(self, x):
        self._goto(x, self._y)

    def sety(self, y):
        self._goto(self._x, y)

    def setheading(self, to_angle):
        self._set_heading(to_angle)

    seth = setheading

    def home(self):
        self._goto(0, 0)
        self._set_heading(0)

    def circle(self, radius, extent=None, steps=None):
        radius = float(radius)
        if extent is None:
            extent = 360.0
        extent = float(extent)
        if steps is None:
            frac = abs(extent) / 360.0
            steps = 1 + int(min(11 + abs(radius) / 6.0, 59.0) * frac)
        w = extent / steps
        w2 = 0.5 * w
        length = 2.0 * radius * _math.sin(_math.radians(w2))
        if radius < 0:
            length, w, w2 = -length, -w, -w2
        self.left(w2)
        for _ in range(steps):
            self.forward(length)
            self.left(w)
        self.left(-w2)

    def dot(self, size=None, *color):
        if size is None:
            size = max(self._width + 4, self._width * 2)
        c = _color_to_css(color) if color else self._pencolor
        _emit({"o": "dot", "t": self._id, "a": [_r(self._x), _r(self._y)], "r": float(size), "c": c})

    def stamp(self):
        _emit({"o": "stamp", "t": self._id})
        return 0

    def write(self, arg, move=False, align="left", font=("Arial", 8, "normal")):
        size = 8
        try:
            size = int(font[1])
        except Exception:
            pass
        _emit({"o": "text", "t": self._id, "a": [_r(self._x), _r(self._y)], "x": str(arg),
               "c": self._pencolor, "f": size, "al": str(align)})

    # ---- state ----
    def position(self):
        return (round(self._x, 6), round(self._y, 6))

    pos = position

    def xcor(self):
        return self._x

    def ycor(self):
        return self._y

    def heading(self):
        return self._heading

    def distance(self, x, y=None):
        if y is None:
            if isinstance(x, Turtle):
                x, y = x.pos()
            else:
                x, y = x
        return _math.hypot(float(x) - self._x, float(y) - self._y)

    def towards(self, x, y=None):
        if y is None:
            if isinstance(x, Turtle):
                x, y = x.pos()
            else:
                x, y = x
        return _math.degrees(_math.atan2(float(y) - self._y, float(x) - self._x)) % 360.0

    # ---- pen ----
    def penup(self):
        self._pendown = False

    pu = up = penup

    def pendown(self):
        self._pendown = True

    pd = down = pendown

    def isdown(self):
        return self._pendown

    def pensize(self, width=None):
        if width is None:
            return self._width
        self._width = max(float(width), 0.1)

    width = pensize

    def speed(self, speed=None):
        if speed is None:
            return self._speed
        names = {"fastest": 0, "fast": 10, "normal": 6, "slow": 3, "slowest": 1}
        if isinstance(speed, str):
            speed = names.get(speed, 3)
        speed = int(round(float(speed)))
        if not 0.5 < speed < 10.5:
            speed = 0
        self._speed = speed
        _emit({"o": "speed", "t": self._id, "v": speed})

    def pencolor(self, *args):
        if not args:
            return self._pencolor
        self._pencolor = _color_to_css(args)
        self._look()

    def fillcolor(self, *args):
        if not args:
            return self._fillcolor
        self._fillcolor = _color_to_css(args)
        self._look()

    def color(self, *args):
        if not args:
            return (self._pencolor, self._fillcolor)
        if len(args) == 2 and not all(isinstance(a, (int, float)) for a in args):
            self._pencolor = _color_to_css((args[0],))
            self._fillcolor = _color_to_css((args[1],))
        else:
            self._pencolor = self._fillcolor = _color_to_css(args)
        self._look()

    def begin_fill(self):
        self._filling = True
        self._fill_points = [[_r(self._x), _r(self._y)]]
        self._fill_lines = []

    def end_fill(self):
        if self._filling and len(self._fill_points) > 2:
            _emit({"o": "fill", "t": self._id, "p": self._fill_points, "c": self._fillcolor,
                   "s": self._fill_lines})
        self._filling = False
        self._fill_points = []
        self._fill_lines = []

    def filling(self):
        return self._filling

    def hideturtle(self):
        self._visible = False
        _emit({"o": "vis", "t": self._id, "v": False})

    ht = hideturtle

    def showturtle(self):
        self._visible = True
        _emit({"o": "vis", "t": self._id, "v": True})

    st = showturtle

    def isvisible(self):
        return self._visible

    def shape(self, name=None):
        if name is None:
            return self._shape
        self._shape = str(name)
        self._look()
        self._wait(0, now=True)

    def shapesize(self, *a, **k):
        pass

    turtlesize = shapesize

    def clear(self):
        _emit({"o": "clear", "t": self._id})

    def reset(self):
        self.clear()
        self._pendown = False
        self.home()
        self._pendown = True
        self._pencolor = self._fillcolor = "black"
        self._width = 1.0
        self._look()

    def getscreen(self):
        return Screen()

    def degrees(self, fullcircle=360.0):
        pass

    def hideturtle_all(self):
        pass


Pen = RawTurtle = RawPen = Turtle


def _get_default():
    if _default[0] is None:
        _default[0] = Turtle()
    return _default[0]


def _reset_all():
    """Called by Kalam before each run so every run starts with a fresh screen."""
    _all_turtles.clear()
    _next_id[0] = 0
    _screen[0] = None
    _default[0] = None
    _COLOR_MODE[0] = 1.0


def _make_turtle_func(name):
    def f(*args, **kwargs):
        return getattr(_get_default(), name)(*args, **kwargs)

    f.__name__ = name
    return f


def _make_screen_func(name):
    def f(*args, **kwargs):
        return getattr(Screen(), name)(*args, **kwargs)

    f.__name__ = name
    return f


_TURTLE_FUNCS = [
    "forward", "fd", "backward", "back", "bk", "left", "lt", "right", "rt", "goto", "setpos",
    "setposition", "setx", "sety", "setheading", "seth", "home", "circle", "dot", "stamp", "write",
    "position", "pos", "xcor", "ycor", "heading", "distance", "towards", "penup", "pu", "up",
    "pendown", "pd", "down", "isdown", "pensize", "width", "speed", "pencolor", "fillcolor", "color",
    "begin_fill", "end_fill", "filling", "hideturtle", "ht", "showturtle", "st", "isvisible", "shape",
    "shapesize", "turtlesize", "clear", "reset", "degrees",
    "say", "think", "glide", "next_costume", "set_size", "change_size", "bounce",
    "set_effect", "change_effect", "clear_effects", "rainbow", "random_position", "play_note",
    "start_sound", "play_sound",
]
_SCREEN_FUNCS = [
    "bgcolor", "colormode", "title", "setup", "screensize", "tracer", "update", "delay", "mode",
    "listen", "onkey", "onkeypress", "onkeyrelease", "onclick", "onscreenclick", "ontimer", "done",
    "mainloop", "exitonclick", "bye", "clearscreen", "resetscreen", "turtles", "window_width",
    "window_height", "backdrop", "celebrate",
]

for _n in _TURTLE_FUNCS:
    globals()[_n] = _make_turtle_func(_n)
for _n in _SCREEN_FUNCS:
    if _n not in globals() or _n in ("clear", "reset"):
        globals()[_n] = _make_screen_func(_n)

__all__ = _TURTLE_FUNCS + _SCREEN_FUNCS + ["Turtle", "Pen", "RawTurtle", "Screen", "Terminator",
                                          "TurtleGraphicsError"]

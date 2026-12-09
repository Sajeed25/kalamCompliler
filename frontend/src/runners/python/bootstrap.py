# Runs once when Python starts in the browser. Sets up input(), time.sleep()
# and the turtle module, and defines _kalam_run() which runs student code and
# returns a JSON summary that the error explainer understands.
import builtins
import json
import sys
import time
import traceback
import types

import kalam_bridge

sys.path.insert(0, "/home/pyodide/kalam")


class KalamNoInput(EOFError):
    """input() can't pause on this page (no cross-origin isolation)."""


def _kalam_input(prompt=""):
    if prompt:
        sys.stdout.write(str(prompt))
    sys.stdout.flush()
    if not kalam_bridge.can_pause():
        raise KalamNoInput("KALAM_NO_INPUT: this page can't wait for typing (not cross-origin isolated)")
    line = kalam_bridge.read_line()
    if line is None:
        raise KeyboardInterrupt
    return line


def _kalam_sleep(secs):
    secs = float(secs)
    if secs < 0:
        raise ValueError("sleep length must be non-negative")
    sys.stdout.flush()
    kalam_bridge.sleep(secs)


builtins.input = _kalam_input
time.sleep = _kalam_sleep


def _user_frames(tb_exc):
    return [f for f in tb_exc.stack if f.filename == "main.py"]


def _kalam_run_plain(src):
    if "turtle" in sys.modules:
        sys.modules["turtle"]._reset_all()
    g = {"__name__": "__main__", "__builtins__": builtins}
    try:
        code = compile(src, "main.py", "exec")
        exec(code, g)
        return json.dumps({"ok": True})
    except SystemExit:
        return json.dumps({"ok": True})
    except KeyboardInterrupt:
        return json.dumps({"ok": False, "stopped": True})
    except BaseException as e:  # noqa: BLE001 - we report every student error
        te = traceback.TracebackException.from_exception(e)
        frames = _user_frames(te)
        te.stack = traceback.StackSummary.from_list(frames)
        raw = "".join(te.format())
        line = None
        col = None
        if isinstance(e, SyntaxError) and e.filename == "main.py":
            line = e.lineno
            col = e.offset
        elif frames:
            line = frames[-1].lineno
        kind = "compile" if isinstance(e, SyntaxError) else "runtime"
        if isinstance(e, MemoryError):
            kind = "memory"
        return json.dumps(
            {
                "ok": False,
                "error": {
                    "kind": kind,
                    "type": type(e).__name__,
                    "message": str(e),
                    "line": line,
                    "column": col,
                    "raw": raw,
                },
            }
        )
    finally:
        try:
            sys.stdout.flush()
            sys.stderr.flush()
        except Exception:
            pass


# ---- "Watch it run": record each line the program runs, with its variables ----
_MAX_TRACE = 1000
_SKIP_TYPES = (types.ModuleType, types.FunctionType, types.BuiltinFunctionType, type)


def _kalam_repr(v):
    try:
        r = repr(v)
    except Exception:  # noqa: BLE001
        r = "?"
    return r if len(r) <= 60 else r[:57] + "..."


def _kalam_vars(frame):
    out = {}
    for k, v in list(frame.f_locals.items()):
        if k.startswith("_") or isinstance(v, _SKIP_TYPES):
            continue
        out[k] = _kalam_repr(v)
        if len(out) >= 30:
            break
    return out


class _KalamTee:
    """Counts what the program prints, so each step knows how much output came before it."""

    def __init__(self, base, state):
        self._base = base
        self._state = state

    def write(self, s):
        self._state["o"] += len(s)
        return self._base.write(s)

    def flush(self):
        return self._base.flush()

    def __getattr__(self, name):
        return getattr(self._base, name)


def _kalam_run(src, trace=False):
    if not trace:
        return _kalam_run_plain(src)
    steps = []
    state = {"o": 0, "truncated": False}

    def tracer(frame, event, arg):
        if frame.f_code.co_filename != "main.py":
            return None
        if event == "line":
            if len(steps) >= _MAX_TRACE:
                state["truncated"] = True
                return None
            name = frame.f_code.co_name
            steps.append({"l": frame.f_lineno, "f": "" if name == "<module>" else name, "v": _kalam_vars(frame), "o": state["o"]})
        elif event == "return" and frame.f_code.co_name == "<module>" and not state["truncated"]:
            steps.append({"l": 0, "f": "", "v": _kalam_vars(frame), "o": state["o"]})  # finished
        return tracer

    old = sys.stdout
    sys.stdout = _KalamTee(old, state)
    sys.settrace(tracer)
    try:
        result = json.loads(_kalam_run_plain(src))
    finally:
        sys.settrace(None)
        sys.stdout = old
    result["trace"] = steps
    result["truncated"] = state["truncated"]
    return json.dumps(result)

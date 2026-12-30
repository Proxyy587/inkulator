"""Handwritten maths in a notebook cell. The work happens in the browser; Python receives what was read."""
import pathlib

import anywidget
import traitlets

__version__ = "0.1.0"


class Board(anywidget.AnyWidget):
    """A whiteboard that reads, solves and answers handwritten maths."""

    _esm = pathlib.Path(__file__).parent / "board.js"
    degrees = traitlets.Bool(False).tag(sync=True)
    height = traitlets.Int(420).tag(sync=True)
    strokes = traitlets.List([]).tag(sync=True)
    lines = traitlets.List([]).tag(sync=True)

    def clear(self):
        """Empty the board."""
        self.strokes = []

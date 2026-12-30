# inkulator for Jupyter

```python
from inkulator import Board

board = Board()
board            # write in the cell with a mouse, pen or finger
board.lines      # [{'text': '3x+5=20', 'latex': '3x+5=20', 'answers': ['x=5']}]
```

`Board(degrees=True, height=500)` reads angles in degrees and makes a taller board. `board.clear()` empties it.

Everything runs in the notebook page. Nothing is sent anywhere. The model was trained partly on the HWRT database (ODbL 1.0); see NOTICE.md.

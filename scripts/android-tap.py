"""Tap an enabled control in a captured Android UI hierarchy.

Use a case-insensitive, exact control label or field:1, field:2, etc. The
emulator test reads the visible controls instead of assuming fixed pixels.
"""
import re
import subprocess
import sys
import xml.etree.ElementTree as ET


def center(path, target):
    fields = []
    buttons = []
    for node in ET.parse(path).iter("node"):
        if node.get("enabled") != "true":
            continue
        coords = re.findall(r"-?\d+", node.get("bounds", ""))
        if len(coords) != 4:
            continue
        x, y, right, bottom = map(int, coords)
        if right <= x or bottom <= y:
            continue
        point = ((x + right) // 2, (y + bottom) // 2)
        if node.get("class") == "android.widget.EditText":
            fields.append(point)
        labels = (node.get("text", ""), node.get("content-desc", ""))
        if node.get("clickable") == "true" and any(
            value.casefold().strip() == target.casefold() for value in labels
        ):
            buttons.append(point)
    field = re.fullmatch(r"field:([1-9]\d*)", target)
    if field:
        index = int(field[1]) - 1
        if index < len(fields):
            return fields[index]
    elif len(buttons) == 1:
        return buttons[0]
    raise SystemExit(f"Missing or ambiguous control {target!r} in {path}")


if __name__ == "__main__":
    x, y = center(*sys.argv[1:])
    subprocess.run(["adb", "shell", "input", "tap", str(x), str(y)], check=True)

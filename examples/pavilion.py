"""Original furnishing study for the fictional Northlight example."""

from kit import box, cyl
import furniture as f
from architecture import slats


def furnish(plan):
    slats((-4.74, 1), (-4.74, 7), 0, 3.3, 38)
    slats((1.5, 0), (2, 0), 0, 3.3, 6)
    box("Rug", (-2.56, 4.62, 0.016), (3.85, 4.15, 0.032), "Wool", 0.012)
    f.club(-2.5, 3.12, -0.25)
    f.club(-1.9, 5.86, 2.93)
    f.padded("Seat", (-4, 4.51, 0.38), (0.99, 3.56, 0.36), "Boucle")
    f.padded("Back", (-4.39, 4.51, 0.79), (0.32, 3.56, 0.78), "Boucle")
    cyl("Base", (-2.45, 4.5, 0.2), 0.36, 0.4, "Walnut", 0.015)
    cyl("Table", (-2.45, 4.5, 0.433), 0.83, 0.079, "Stone", 0.012, vertices=56)
    f.books((-2.19, 4.14, 0.473), 1.1, 0.23)
    f.vessel((-2.67, 4.66, 0.473), 0.36, "Porcelain")
    f.boughs((-2.67, 4.66, 0.823), 0.55, 19)
    f.bowl((2.56, 3.12, 0.98), 0.55, "Honed basalt")
    for i in range(3):
        f.dining_chair(1.5, 3 + i, 1.57)
    box("Pendant", (2.65, 4, 2.22), (0.07, 2.8, 0.07), "Glow", 0.009)
    for y in (2.8, 5.2):
        cyl("Flex", (2.65, y, 2.76), 0.012, 1.08, "Bronze")
    for i in range(5):
        f.lantern((-1) ** i * 1.65, -1.1 - i * 1.8, -0.1, 1)
    for i, x in enumerate((-5.9, 6.1, -7.4, 8.5)):
        f.boughs((x, -2 + i * 2, -0.12), 4.8, i + 97, 12)

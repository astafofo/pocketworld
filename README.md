# Pocketworld

Pocketworld is a small, original isometric island-builder. Its board art is drawn from code into a canvas; every island is made from the same editable grid, not a pre-rendered scene.

**Planned demo:** https://astafofo.github.io/pocketworld/

## Features
- Seeded islands with editable grass, sand, stone, and water tiles.
- Place trees, a little house, blooms, lamps, paths, and bridges; bridges can span water tiles.
- Pan and zoom the island, switch its lighting from day to night, and use undo/redo.
- Save and load one island in local browser storage; export the visible canvas as a PNG.
- Responsive canvas sizing and pointer-based tap/drag interactions, including touch.

## Technology
Vanilla HTML, CSS, JavaScript, and Canvas 2D; no external game art, libraries, or runtime services.

## Project controls
- Choose an item in the bottom inventory, then click or tap a board tile.
- Drag the board to pan; use the wheel or `−` / `+` to zoom; `⌖` recenters.
- Focus the board with `Tab`, then use arrow keys to move its highlighted tile and `Enter` or `Space` to use the selected tool.
- Set a seed and choose **New Island** to generate a deterministic layout.
- Use **Undo**, **Redo**, **Save**, **Load**, and **PNG** in the edit strip. Select **Erase** to clear a tile back to water.
- **Day/Night** changes the island's lighting.

## Local use
Open `index.html` in a current desktop or mobile browser. The project is self-contained and uses relative local assets.

## Limits
Only one saved island is stored per browser profile, on this device. The PNG captures the current canvas viewport, not a separate high-resolution print render.

## License
The project is released under the MIT License. See `LICENSE`.

# Tower Animation Workshop

The workshop exports transparent 512 × 512 WebP sprites and six-frame WebP atlases. Each atlas has three columns and two rows with 512 × 512 cells, read left to right from the top.

- Volley uses one crew atlas and one weapon atlas. The renderer places both assets at the four waist anchors, mirrors the left pair, and draws the front parapet last. The rear pair is scaled to 68% of the single-archer sprite and the front pair to 72%. The deck uses the existing centered repaint. The effects atlas is empty because the game draws flying arrows.
- Cannon Levels I–III have a fixed mount export, an isolated barrel export, separate foreground cheeks and effects, and a composite atlas. Levels II and III have independent full-body crew sheets. The barrel sprites slide through the recoil poses. Twin Battery uses one duplicated barrel template and a fixed saddle brace. The near barrel fires in frame 3 and the far barrel in frame 4. Its Ready effect cell is empty.
- The built-in ImageGen tool produced the new Volley figure, cannon components, and full-body gunners. The Volley bow was drawn at the registered grip positions. Cannon effects were drawn at the registered vent and muzzle positions.

## Longbow

**arrow-a (Longbow tower, only needed if you're redoing it to remove the stray mark)**
```text
Use case: stylized-concept. Draw the EMPTY Last Light Keep Archer Tower specialization Longbow, matching the attached Longbow base exactly in shape, colours, camera and placement; this is a clean repaint, not a redesign. A single 512 × 512 image on a genuinely transparent background. A tall, narrow warm grey #cfc7b6 stone shaft with a long forest green #3f8f3f banner down the front carrying one golden arrowhead, brass caps at the top of the shaft, timber brackets flaring out to a small honey-brown timber lookout. The whole tower is symmetric about the cell's vertical centre line (x = 256): the deck, shaft, banner and brackets all share that centre. The lookout's back wall and floor are visible; the low front rail, at knee height, is separated from the deck by a strong outline so it can be cut into its own layer. No flagpole, pennant, hanging props, characters, weapons, ground, shadows, text, stray marks, single-pixel lines or specks anywhere on the canvas. Chunky dark brown #2c2416 outlines, broad flat cel shading, restrained texture. Must read at 64 px.
```

**arrow-a crew (Longbow marksman)**
```text
Use case: stylized-concept. A six-pose sheet for the Longbow marksman, registered to the attached Longbow tower base: a transparent grid of three columns by two rows of 512 × 512 cells, read left to right from the top. In every cell the figure stands exactly where the tower's lookout deck is in the attached base, so the cells can be stacked straight on top of it.

Proportions and style: MATCH THE ATTACHED LEVEL I ARCHER'S CHIBI PROPORTIONS. A big hood and head about one third of the visible figure, a short stubby body, simple mitten-like gloves, minimal costume detail (no buttons, buckles or vest seams). Waist up, about 1.3× the Level I archer: from the top of the hood at about y = 60 down to the deck's front rail at about y = 190. FACELESS: a plain skin-tone oval under the hood, no features.

Placement: the body's centre line is the cell's vertical centre (x = 256) in EVERY frame. No part of the figure goes left of the deck's left corner post (x ≈ 190); the reach is to screen right, where the bow is. The hips stay at the same point in every cell; only the arms move.

Costume, identical in every cell: a gold-trimmed dark pine hood, one olive shoulder pad on the left shoulder, a short green mantle, tan gloves, and a brown leather quiver ALWAYS fully visible behind the left shoulder with its strap across the chest. Its arrows have off-white fletching with red-brown tips. Each arm always attaches at its own shoulder. Body turned three-quarters toward screen right.

Hands: the bow fist is a closed glove with the thumb on top and an upright opening through it, for a vertical bow stave drawn on a separate layer. Any hand near the quiver shows exactly four fingers and a thumb, and the fletching never touches or overlaps the fingers.

Poses, each clearly different from its neighbours:
1 Ready: calm rest. Both arms down, the bow fist at the right hip, the draw hand resting at the belt. Nothing raised.
2 Raise: the bow arm swings up to chest height in front of the body; the draw hand reaches up over the left shoulder and grips ONE arrow just below its fletching, lifting it out of the quiver, with a clear gap between the fist and the fletching.
3 Draw: the bow arm straight out to screen right at shoulder height; the draw hand pulled back to the middle of the chest.
4 Aim: full draw. The draw hand anchored at the side of the jaw, beside the hood's opening rather than across the face; the draw elbow raised HIGH and pulled back to shoulder height; shoulders square.
5 Release: the draw hand snaps back past the ear, slightly open, fingers relaxed; the bow arm stays extended.
6 Recover: the bow arm lowering to waist height; the draw hand dropping toward the belt, on the way back to Ready.

Draw only the figure: no bow, no arrows other than the one in frame 2's hand, no tower, no props. Thick dark brown #2c2416 ink contours, broad flat colour. No stray marks, lines or specks.
```

**arrow-a weapon (Longbow bow)**
```text
Use case: stylized-concept. A six-pose sheet for the Longbow's bow, registered to the attached Longbow tower base and marksman sheet: a transparent grid of three columns by two rows of 512 × 512 cells, read left to right from the top. In each cell the grip sits exactly where that frame's bow fist is on the marksman sheet.

The bow: a true LONGBOW, a single slightly curved stave of honey-brown wood with a dark leather grip and small brass tips, about as tall as the marksman from hood to rail (about 130 px). Always held nearly UPRIGHT, tilted at most 10°, never flat or diagonal like a crossbow. The whole bow stays ABOVE the deck's front rail (y ≈ 150) and to the right of the marksman's centre line in every frame; it never hangs through the rail, the floor or the brackets below the lookout.

Poses:
1 Ready: held low and slack beside the right hip, upright, its lower tip resting just above the rail, no arrow.
2 Raise: lifting to chest height, upright, string slack, no arrow yet.
3 Draw: upright at shoulder height, an arrow nocked, the string pulled halfway back toward the chest, the arrow pointing straight to screen right.
4 Aim: deeply bent, the string pulled back to the jaw anchor, a long arrow along the stave pointing straight to screen right.
5 Release: the stave snaps straight with a slight forward lean, the string vibrating, NO arrow (the game draws the flying arrow).
6 Recover: lowering toward the hip, upright, string slack, no arrow.

Thick dark brown #2c2416 ink outlines, flat colour. No figure, hands, tower, flying arrows, stray marks, lines or specks.
```

The workshop uses the original tower texture, cleaned and recentered on x = 256. ImageGen produced the six chibi crew poses. The upright stave, grip and nocked arrows were drawn to each pose. The transparent Longbow effects atlas is empty because the game draws the projectile.

## Volley

**arrow-b (Volley tower, a clean repaint)**
```text
Use case: stylized-concept. Repaint the attached Volley tower exactly, keeping its shape, colours, camera and placement; this is a cleanup, not a redesign. A single 512 × 512 image on a genuinely transparent background. A squat square warm grey #cfc7b6 stone tower with an arched timber door, honey-brown timber brackets, and a wide, nearly square timber deck on top with corner posts and a low front parapet. One purple banner with green trim hangs at the centre of the parapet. The whole tower is symmetric about the cell's vertical centre line (x = 256). The deck floor and back wall are visible and EMPTY; the front parapet is separated from the deck by a strong outline so it can be cut into its own layer. No characters, weapons, flags on poles, ground, shadows, text, stray marks, single-pixel lines or specks. Chunky dark brown #2c2416 outlines, broad flat cel shading, restrained texture. Must read at 64 px.
```

**arrow-b crew (one Volley archer; the game places four copies)**
```text
Use case: stylized-concept. A six-pose sheet for ONE Volley archer: a transparent grid of three columns by two rows of 512 × 512 cells, read left to right from the top. The same single figure in every cell, centred on the cell's vertical centre line (x = 256) with the hips at the same point in every cell; only the arms move. MATCH THE ATTACHED LEVEL I ARCHER'S CHIBI PROPORTIONS AND SIZE: a big hood and head about one third of the visible figure, a short stubby body, mitten-like gloves, minimal costume detail. Waist up, about 100 px tall from the top of the hood to the waist. FACELESS: a plain skin-tone oval under the hood, no features. Costume, identical in every cell: an aubergine hood with a pale sage brow band, a short moss-green shoulder cape with a gold clasp, brown bracers, and a brown quiver ALWAYS fully visible behind the left shoulder, its arrows with off-white fletching and red-brown tips. Each arm always attaches at its own shoulder. Body turned three-quarters toward screen right. The bow fist always has the thumb on top and an upright opening for a vertical bow drawn on a separate layer; any hand near the quiver shows exactly four fingers and a thumb, and the fletching never touches the fingers. 1 Ready: calm rest, both arms down, bow fist at the right hip, draw hand at the belt. 2 Raise: bow arm up to chest height; the draw hand grips ONE arrow below its fletching, lifting it from the quiver, with a clear gap between fist and fletching. 3 Draw: bow arm straight out to screen right at shoulder height, draw hand pulled back to the chest. 4 Aim: full draw, draw hand anchored at the jaw beside the hood's opening, draw elbow raised high to shoulder height. 5 Release: draw hand snaps back past the ear, slightly open; bow arm stays out. 6 Recover: bow arm lowering, draw hand dropping toward the belt. Draw only this one figure: no bow, no other arrows, no tower, no other archers, no props. Thick dark brown #2c2416 ink, broad flat colour, no stray marks.
```

**arrow-b weapon (the Volley archer's bow)**
```text
Use case: stylized-concept. A six-pose sheet for the Volley archer's bow, registered to the attached Volley archer sheet: a transparent grid of three columns by two rows of 512 × 512 cells, read left to right from the top. In each cell the grip sits exactly at that frame's bow fist. A short honey-brown recurve bow with a dark leather grip and small brass tips, about as tall as the archer's waist-up figure, always held nearly UPRIGHT (tilted at most 10°), never flat or diagonal like a crossbow. 1 Ready: low and slack by the hip, no arrow. 2 Raise: lifting to chest height, string slack, no arrow. 3 Draw: upright at shoulder height, an arrow nocked, string half drawn, arrow pointing straight to screen right. 4 Aim: deeply bent, string at the jaw, arrow pointing straight to screen right. 5 Release: stave snapping straight, string vibrating, NO arrow (the game draws the flying arrows). 6 Recover: lowering, string slack, no arrow. Thick dark brown #2c2416 outlines, flat colour. No figure, hands, flying arrows, stray marks or specks.
```

On the 512 px deck, the four copies of the archer and bow go at these points, measured where each archer's centre line meets the waist:

| Archer | Position | Facing | Notes |
|---|---|---|---|
| Back left | (195, 175) | Left (mirrored) | |
| Back right | (315, 175) | Right | |
| Front left | (165, 205) | Left (mirrored) | Drawn after the back pair, so it overlaps them |
| Front right | (345, 205) | Right | Drawn after the back pair, so it overlaps them |

The front parapet layer is drawn last, over all four.

## Ground-mounted cannon upgrades

**cannon-1**
```text
Use case: stylized-concept. Original Last Light Keep 2D tower-defense production sheet: two separate components side by side on a genuinely transparent background, with wide gutters and no overlap. Both at the same elevated three-quarter frontal camera, about 30° down, light from the upper left, so they align in software. Thick even dark brown #2c2416 outlines, broad flat cel shading, very restrained texture. Honey-brown timber #9a6a3a, dark navy iron #3a3e5a, brass #d8a030. NO stone emplacement, NO platform, NO ground: the mount sits directly on the map. LEFT, THE MOUNT: a low round honey-brown timber turntable, about 60% of the canvas width, held by one iron ring with exactly four brass bolts evenly spaced around the visible front. On top, two chunky timber cheek blocks facing each other, each with an iron cap strap over an empty round trunnion seat. Strictly symmetric about its vertical centre line. One small powder keg bolted to the turntable's front right edge. No wheels. RIGHT, THE BARREL ALONE: a FAT, stubby navy iron barrel, its diameter about half its length, a slight taper, a thick flared brass muzzle ring, exactly two brass bands, a round brass cascabel knob at the back, and a short trunnion pin sticking out of each side at the balance point, sized to drop into the mount's seats. It aims screen right, very slightly up. No people, cannonballs, smoke, text or stray marks. Chunky silhouette that reads at 64 px.
```

**cannon-2**
```text
Use case: stylized-concept. Original Last Light Keep 2D tower-defense production sheet: two separate components side by side on a genuinely transparent background, with wide gutters and no overlap, matching the attached Level I cannon components in camera, line weight and palette. NO stone emplacement, NO platform, NO ground. LEFT, THE MOUNT: the SAME footprint and turntable diameter as Level I, now a thicker two-step turntable, timber on top of a riveted navy iron drum, with exactly six brass bolts evenly spaced around the visible front. Taller timber cheek blocks banded in iron, each with an iron cap strap over an empty round trunnion seat. Strictly symmetric. Two small powder kegs bolted to the front right edge and a rack of exactly three cannonballs at the front left. No wheels. RIGHT, THE BARREL ALONE: FATTER and slightly longer than Level I, its diameter about half its length, exactly three brass bands, a heavy flared brass muzzle, a brass cascabel knob, and trunnion pins at the balance point sized for the seats. It aims screen right, very slightly up. No people, smoke, text or stray marks. Reads at 64 px.
```

**cannon-3 (Twin Battery)**
```text
Use case: stylized-concept. Original Last Light Keep 2D tower-defense production sheet: two separate components side by side on a genuinely transparent background, with wide gutters and no overlap, matching the attached Level II cannon components in camera, line weight and palette. Draw it like a clean, deliberate game asset: strict symmetry, exact repeated parts, even spacing, no random detail. NO stone emplacement, NO platform, NO ground. LEFT, THE MOUNT: the SAME footprint and turntable diameter as Level II, with the navy iron drum now banded in brass, and exactly eight brass bolts evenly spaced around the visible front. On top, ONE wide iron saddle with three upright timber-and-iron cheeks in a row (left, centre, right), making two identical empty trunnion seats side by side with a clear gap between them. Two powder kegs bolted at the front right edge, and a rack of exactly three cannonballs at the front left, sitting fully inside the rack. No wheels. RIGHT, THE BARRELS ALONE: TWO IDENTICAL fat navy barrels, the SAME barrel drawn twice, each with exactly two brass bands, a flared round brass muzzle and a brass cascabel. They lie parallel, side by side, joined only by one straight iron yoke bar through their trunnions, with a clear, even gap between the barrels along their whole length. Both aim screen right, very slightly up. The far barrel is offset up and back by exactly the gap, so both muzzle rings show, the same size and the same round shape. No smoke, no vent wisps, no people, no text, no stray marks. Reads at 64 px.
```

**gunner (now full body)**
```text
Use case: stylized-concept. Last Light Keep 2D cartoon cannon gunner, a six-pose sheet on a genuinely transparent background: three columns by two rows of 512 × 512 cells, read left to right from the top. The SAME stout, dwarf-like gunner in every cell, FULL BODY, about 130 px tall, feet on one fixed ground line at the same point in every cell, body turned three-quarters toward screen right. Chibi proportions matching the attached Archer: a big head, a short body, stubby legs, mitten-like gloves. Faceless: a plain skin-tone face with a big bushy beard. Brown leather cap, ochre apron, brown boots (make a second sheet in a dark grey iron helmet and a brown apron for Level III). Identical costume in every cell. 1 Ready: standing, holding a short dark linstock up, a tiny glowing tip. 2 Prime: stepping forward to touch the linstock down to the vent at about his chest height, leaning away, free hand clapped over one ear. 3 Fire: flinching, head ducked into the shoulders, knees bent. 4 Recoil: rocked back a step, arms flung out. 5 Smoke: straightening up, linstock lowered, waving smoke away. 6 Settle: back toward Ready, linstock coming up. No cannon, ground, background, text, stray marks, or props bigger than the linstock. Thick dark brown #2c2416 ink, broad flat colour.
```

## Cannon specializations

**cannon-a (Siege Mortar)**
```text
Use case: stylized-concept. Original Last Light Keep 2D tower-defense production sheet. Two separate component sprites side by side on a genuinely transparent background, with wide gutters and no overlap: LEFT the emplacement, RIGHT the isolated gun on its mount. Both at the same elevated three-quarter frontal camera, about 30° down, light from the upper left, so the parts align in software. Thick even dark brown #2c2416 outlines, broad flat cel shading, very restrained painted texture. Warm grey stone #cfc7b6, honey-brown timber #9a6a3a, dark navy iron #3a3e5a, brass #d8a030. The gun sits on a FIXED pivot mount, a squat round turntable that the barrel swivels on: NO wheels, NO wheeled carriage, nothing that suggests it can roll. Squat, chunky silhouette that reads at 64 px. No people, ground, shadows outside the components, scenery, text or labels. Left: a very broad, low, round grey stone drum with a dark empty well in the middle, and a giant cannonball on a small timber cradle beside it. Right: Siege Mortar, one squat navy mortar cup pointing steeply up and to screen right, with a visible hollow ellipse at the mouth, two massive brass rings and a heavy iron trunnion yoke bolted to a low round turntable that fits the well.
```

**cannon-b (Scattergun)**
```text
Use case: stylized-concept. Original Last Light Keep 2D tower-defense production sheet. Two separate component sprites side by side on a genuinely transparent background, with wide gutters and no overlap: LEFT the emplacement, RIGHT the isolated gun on its mount. Both at the same elevated three-quarter frontal camera, about 30° down, light from the upper left, so the parts align in software. Thick even dark brown #2c2416 outlines, broad flat cel shading, very restrained painted texture. Warm grey stone #cfc7b6, honey-brown timber #9a6a3a, dark navy iron #3a3e5a, brass #d8a030. The gun sits on a FIXED pivot mount, a squat round turntable that the barrel swivels on: NO wheels, NO wheeled carriage, nothing that suggests it can roll. The gun aims screen right. Squat, chunky silhouette that reads at 64 px. No people, ground, shadows outside the components, scenery, text or labels. Left: a low, empty, square grey stone emplacement with a low timber front rail, canvas grapeshot bags and a small wooden pellet crate. Right: Scattergun, one short, horizontally aimed blunderbuss cannon with a very wide brass bell mouth and a dark navy iron rear, held in short timber cheeks on a compact round turntable.
```

**cannon effects**
```text
Use case: stylized-concept. A six-frame muzzle effects sheet for a cannon aimed screen right, on a genuinely transparent background: three columns by two rows of 512 × 512 cells, read left to right from the top, with the muzzle at the same point in every cell. Thick dark brown ink, flat cel colours, matching the attached cannon sprite. NO cannonball in any frame. 1 Ready: one thin curling wisp at the back of the barrel (the lit fuse). 2 Prime: a small bright spark star at the touch-hole on top of the barrel's rear. 3 Fire: a large flash bursting OUT of the muzzle along the barrel's line, a 5–7 point star about 1.5× the bore diameter, a white-yellow core with an orange rim; a small puff jumping up from the touch-hole; a little dust kick at the base. 4 Recoil: the flash becomes a big round smoke ball at the muzzle, dark grey with an orange heart. 5 Smoke: the smoke ball twice as big, lighter grey, drifting up and forward, with two falling embers. 6 Settle: two or three pale fading wisps.
```

For the Twin Battery effects, add this line to the end of that prompt: "Two barrels side by side; paint the far barrel's flash one frame later than the near one's."

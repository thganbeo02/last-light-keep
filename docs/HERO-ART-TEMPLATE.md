# Hero art template: Hand-Inked Fantasy, Faceless Chibi

Reusable prompts for new hero art. Fill in the `[BRACKETS]` and attach the reference images each template names.

## 1. Master reference system

| Reference | File | What it controls |
| --- | --- | --- |
| Image A: full illustration | [style-illustration.webp](art/style-illustration.webp) | Character anatomy, linework, clothing, materials, facial rendering and shading |
| Image B: gameplay sprites | [style-sprites.webp](art/style-sprites.webp) | Chibi proportions, faceless design, camera angle, equipment scale and combat poses |
| Image C: character reference (optional) | The new hero's sheet, e.g. [aldric-sheet.jpg](art/aldric-sheet.jpg) | The identity and equipment of the hero being generated |

When creating a new hero, label style references and character references separately in the prompt. Otherwise the generator may give every hero Corwin's clothing or facial features.

## 2. Shared art direction

Keep these consistent across the whole hero roster.

| Design principle | Full illustration | In-game sprite |
| --- | --- | --- |
| Proportions | 5–6 heads tall | 2.5–3 heads tall |
| Face | Expressive, detailed | Faceless |
| Anatomy | Stylized heroic | Compact chibi |
| Outlines | Bold, angular | Thick, simplified |
| Shading | Angular cel shading | Simplified cel shading |
| Equipment | Detailed construction | Exaggerated silhouette |
| Textures | Selective wear and weathering | Minimal |
| Perspective | Three-quarter character view | Slightly elevated three-quarter view |
| Background | Aged parchment | Aged parchment for concepts; transparent for production |
| Color | Rich and controlled | High contrast and readable |

The proportions are targets for future generations, not exact measurements of the current images.

## 3. Template A: full character illustration

Attach Image A (the full Corwin illustration).

```text
Create a full-body character concept illustration for Last Light Keep, an original fantasy tower-defense game.

The attached image is the MASTER ART STYLE REFERENCE. Match its linework, shape language, anatomy, proportions, color rendering, shading and overall artistic treatment as closely as possible. Do not inherit the reference character's identity, costume, equipment or palette.

ART DIRECTION

Hand-drawn 2D fantasy cartoon illustration. Bold, dark outer contours with thinner internal lines. Angular, tapered shapes, sharp fabric folds, jagged hair silhouettes and exaggerated fantasy equipment.

Rich matte colors, hard-edged angular cel shading, selective highlights, restrained surface weathering and subtle hand-painted texture.

Stylized heroic proportions, approximately 5–6 heads tall. Elongated torso and legs, natural arm length, expressive facial features and a strong, distinctive silhouette. Avoid short, squat or excessively chibi anatomy.

COMPOSITION
- Vertical 2:3 canvas.
- One full-body character, centered.
- Three-quarter view with a natural, personality-driven pose.
- Entire character and equipment visible from head to toe.
- Warm aged parchment background.
- Distressed dark-brown decorative corner borders.
- Subtle grounded shadow beneath the feet.
- No text, labels, logos or additional characters.

CHARACTER BRIEF

Name: [NAME]
Title: [TITLE]
Age and physique: [DESCRIPTION]
Personality: [DESCRIPTION]
Face and hair: [DESCRIPTION]
Clothing and armor: [DESCRIPTION]
Signature equipment: [DESCRIPTION]
Color palette: [COLORS]
Pose and expression: [DESCRIPTION]

RESTRICTIONS

No photorealism, 3D rendering, voxel art, pixel art, glossy rendering, excessive gradients, anime proportions or unnecessary ornamental details.

The result must look like another character illustrated by the same artist for the same fantasy game.
```

## 4. Template B: faceless gameplay sprite sheet

Attach Image B (the Corwin sprite sheet) as IMAGE 1 and the new hero's approved full illustration as IMAGE 2.

```text
Create a three-pose gameplay sprite concept sheet for Last Light Keep, an original fantasy tower-defense game.

IMAGE 1 is the MASTER GAMEPLAY STYLE REFERENCE. Match its exact proportions, faceless design, camera angle, linework, rendering, shape language and level of detail.

IMAGE 2 is the CHARACTER IDENTITY REFERENCE. Preserve its character design, clothing, equipment, hairstyle, distinguishing features and color palette while simplifying them into the gameplay sprite style of IMAGE 1.

GAMEPLAY ART DIRECTION

Hand-drawn 2D fantasy cartoon game sprites. Compact chibi anatomy, approximately 2.5–3 heads tall, oversized head, compact torso, short limbs and exaggerated signature equipment.

Bold dark outlines, thinner interior lines, angular shapes, flat saturated colors, hard-edged cel shading and selective highlights.

FACELESS DESIGN — MANDATORY

Use a simplified, blank facial area with no drawn eyes, eyebrows, nose, mouth or facial expression. Preserve hairstyle, headwear, helmet and facial silhouette where applicable.

Communicate personality and emotion through posture, silhouette, body language and equipment.

COMPOSITION
- Horizontal 2:1 canvas.
- Exactly three evenly spaced, fully colored gameplay sprites.
- Consistent slightly elevated three-quarter camera angle.
- Identical character scale, anatomy, costume and equipment across all poses.
- Feet aligned to a shared ground baseline.
- Generous separation between sprites and effects.
- Warm aged parchment background with distressed dark-brown corner borders.
- No text, labels or logos.

POSES

LEFT — Idle/combat-ready stance: [DESCRIPTION]

CENTER — Signature ability with stylized visual effects: [DESCRIPTION]

RIGHT — Primary attack with a clear action silhouette: [DESCRIPTION]

RESTRICTIONS

No visible facial features, no realistic anatomy, no 3D rendering, no voxel art, no pixel art, no anime styling, no costume variations between poses, no inconsistent equipment sizes, and no unnecessary detail.

The three sprites must look like the same character performing different actions in the same game engine.
```

## Filling in the brackets

Take names, abilities and equipment from `src/content/heroes.ts` and the hero's model sheet in `docs/art/`, so the art matches the game. Name the CENTER pose after a real ability (for example Aldric's Shield Wall, not an invented one), and base the RIGHT pose on the hero's actual basic attack.

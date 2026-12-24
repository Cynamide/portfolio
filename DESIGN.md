---
name: Learning landscape
colors: { ink: "#170738", paper: "#ffffff", sky: "#dee8ff", valley: "#26165c", plum: "#5a35b8", gold: "#ffd85c" }
typography: { family: "Schibsted Grotesk Variable", display: 500, body: 400, strong: 600 }
---
# Design

**Idea.** A 3D loss landscape. Scrolling is gradient descent from golden peaks to a violet basin. Grains fly in to form a picture of each topic, then fly off and vanish before the next one. They never rest on the hills. The land leads: pictures stay small (about a quarter of the screen width), grains stay fine, and they gather quickly only while the text is near the centre of the screen.

**Pictures.** Flat, never 3D. Each shape is drawn like a small hill on a contour map: stepped bands in the terrain colours with a thin line between them, and a see-through gap where shapes overlap. The opening has a contour-map sun behind the near hills, which becomes a moon in dark mode. Grains gather into the picture, then the sharp drawing takes over. No cut-out photos: the photo of Arjit appears once, whole, in About.

**Colour.** The terrain uses the plasma scale by altitude: indigo, violet, magenta, orange, gold. The sky deepens from pale blue to indigo. Text is only ink or white. Gold is for button feedback and picture accents.

**Dark mode.** The same landscape at night, not a dimmed page. Slopes go near black, contour lines carry the plasma colours, stars appear, and the ball lights the ground around it. Text is lilac white (#f1edff) on deep indigo (#0d0821, panels #191036). The first visit follows the device; the switch in the header is remembered. Every picture has a night twin with the same outline: indigo and violet fills, glowing contour lines. Colours are tokens in `src/index.css`, the scene's `night` value is in `src/scene`.

**Type.** One family. Display is weight 500, tight, up to 212px. Body is 18 to 21px, 46 characters wide.

**Layout.** Copy on the left, picture on the right. On phones the picture travels directly above its copy. Media and wide content use the full width with `data-wide`.

**Legibility.** A dusk veil darkens the land behind copy and clears grains and trail from it. `data-ink` is set live from the luminance behind each block; do not hard-code text colour on the landscape.

**Motion.** Everything follows the scroll, eased by the camera. No replayed section reveals. One swipe, wheel turn or key press glides to the next section and rests with its text and picture in view (`src/scene/guide.js`); touch, links and the scrollbar scroll normally. Reduced motion turns the glide off and shows still scenes with a short fade. A control in Contact pauses ambient drift.

**Notes reader.** Same type and ink on flat pale sky. No landscape: reading comes first.

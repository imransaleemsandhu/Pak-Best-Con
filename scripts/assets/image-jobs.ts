/**
 * One tailored generation job per product image. References are the owner's supplied material ("Related Material/")
 * or the web crops derived from it (public/images/...). See docs/PRODUCT_IMAGE_MAPPING.md for the product mapping.
 */
export interface ImageJob {
  id: string;
  /** Product slug(s) or placement this image is for. */
  for: string[];
  model: "gemini-3.1-flash-image" | "gemini-3-pro-image";
  aspect: "4:5" | "1:1" | "16:9" | "3:2" | "21:9";
  size: "1K" | "2K";
  refs: string[];
  prompt: string;
}

const RM = (name: string) => `Related Material/${name}`;
const PUB = (p: string) => `public/images/${p}`;

/** Shared photographic direction for catalogue images (matches the site's warm stone backdrop #F1F0EC). */
const STUDIO =
  "Photography: professional commercial e-commerce studio photograph, seamless warm light-grey backdrop (#EEEDE9) with a very subtle floor gradient, large softbox key light from upper left plus gentle fill, soft natural contact shadow, true-to-life colours, crisp focus across the product, realistic materials and micro-texture, shot on a full-frame camera with a 100mm lens at f/8. Composition: product centred, filling about 70% of the frame, generous even margins, nothing cropped.";

const NEVER =
  "Strict rules: reproduce the exact product in the reference images — same shape, proportions, number of parts, colours, materials and construction. Do not redesign it, do not add or remove parts, do not add props. Do not add any text, letters, numbers, logos, brand names, labels, certifications, watermarks or hands/people. If the reference shows printed brand names or logos, leave those areas as plain surface while keeping the graphic pattern and colours.";

const INSTRUMENT =
  "Photography: clinical premium studio photograph of a single polished stainless-steel surgical instrument lying diagonally (bottom-left to top-right) on a seamless warm light-grey surface (#EEEDE9), soft overhead diffused light with a long gentle highlight along the steel, faint natural shadow, satin-and-mirror steel finish with realistic reflections, razor-sharp detail of joints, serrations and ratchet teeth, 100mm macro lens, f/11. The whole instrument is visible with even margins.";


/**
 * Editorial / lifestyle scenes for banners and storytelling (text-to-image, no product reference). They are mood images
 * only — never used as the photo of a specific product — so they must not show readable labels, logos or packaging.
 */
const EDITORIAL =
  "Style: premium editorial magazine photography, bright and airy, natural daylight, warm ivory and soft neutral tones with deep emerald green and sunflower yellow accents, refined composition with generous negative space, realistic materials, high dynamic range, shot on a full-frame camera, 35mm lens. No text, no letters, no numbers, no logos, no brand names, no labels, no watermarks, no faces.";

function editorial(id: string, placement: string, aspect: ImageJob["aspect"], subject: string): ImageJob {
  return { id, for: [placement], model: "gemini-3.1-flash-image", aspect, size: "2K", refs: [], prompt: `${subject} ${EDITORIAL}` };
}

function product(id: string, slugs: string[], refs: string[], subject: string, extra = STUDIO): ImageJob {
  return { id, for: slugs, model: "gemini-3.1-flash-image", aspect: "4:5", size: "1K", refs, prompt: `Subject: ${subject}\n\n${extra}\n\n${NEVER}` };
}

function instrument(id: string, slug: string, ref: string, subject: string): ImageJob {
  return product(
    id,
    [slug],
    [ref],
    `${subject} The reference is a line drawing from the manufacturer's catalogue: turn it into a real photographed instrument with exactly the same outline, jaw shape, length ratio, box joint, ratchet and ring handles as the drawing (ignore the separate jaw-detail sketches beside it — they only show the jaw pattern).`,
    INSTRUMENT,
  );
}

export const JOBS: ImageJob[] = [
  // ── IS Sandhu Surgical ──
  instrument("spencer-wells-artery-forceps", "spencer-wells-artery-forceps", PUB("surgical/spencer-wells-artery-forceps.webp"),
    "Spencer Wells artery forceps, straight: short fine jaws with fine transverse serrations along the full jaw length, box joint, three-step ratchet between the shanks, two round ring handles."),
  instrument("rochester-pean-artery-forceps", "rochester-pean-artery-forceps", PUB("surgical/rochester-pean-artery-forceps.webp"),
    "Rochester-Pean artery forceps, straight: longer heavier jaws with full-length transverse serrations, box joint, ratchet, two round ring handles."),
  instrument("moynihan-artery-forceps", "moynihan-artery-forceps", PUB("surgical/moynihan-artery-forceps.webp"),
    "Moynihan artery forceps: slender jaws with transverse serrations on the distal part and smooth proximal part, box joint, ratchet, two round ring handles."),
  instrument("mayo-scissors", "mayo-scissors", PUB("surgical/mayo-scissors.webp"),
    "Mayo dissecting scissors, straight: short sturdy blades with blunt rounded tips, single screw joint, two ring handles of slightly different shape."),
  instrument("metzenbaum-scissors", "metzenbaum-scissors", PUB("surgical/metzenbaum-scissors.webp"),
    "Metzenbaum dissecting scissors: long slender shanks with short fine blunt-tipped blades (blade length much shorter than the shanks), single screw joint, two ring handles."),
  instrument("mayo-hegar-needle-holder", "mayo-hegar-needle-holder-tc", PUB("surgical/mayo-hegar-needle-holder.webp"),
    "Mayo-Hegar needle holder with tungsten-carbide inserts: short strong cross-hatched jaws, box joint, ratchet, and GOLD-coloured ring handles (gold finish only on the rings, as in the drawing) — the gold rings identify the tungsten-carbide grade."),
  instrument("debakey-needle-holder", "debakey-needle-holder-tc", PUB("surgical/debakey-needle-holder.webp"),
    "DeBakey needle holder with tungsten-carbide inserts: very long slim shanks with short narrow jaws, box joint, ratchet, GOLD-coloured ring handles exactly as in the drawing."),
  product("kidney-dish-stainless-steel", ["kidney-dish-stainless-steel"], [PUB("surgical/kidney-dish.webp")],
    "A polished stainless-steel kidney dish (kidney-shaped surgical basin with a rolled rim) exactly matching the reference shape, shown from a 3/4 top view.",
    `${STUDIO} Mirror-polished steel with soft realistic reflections of the studio, no distorted reflections.`),
  product("lotion-bowl-stainless-steel", ["lotion-bowl-stainless-steel"], [PUB("surgical/lotion-bowl.webp")],
    "A polished stainless-steel lotion bowl (round deep surgical bowl with a rolled rim, straight tapered sides) exactly matching the reference, shown from a 3/4 high angle.",
    `${STUDIO} Mirror-polished steel with soft realistic reflections.`),
  product("instrument-tray-stainless-steel", ["instrument-tray-stainless-steel"], [PUB("surgical/instrument-tray.webp")],
    "A stainless-steel rectangular instrument tray with its separate lid (the lid has a central fold-flat handle) exactly as in the reference: lid leaning against / partly beside the open tray, 3/4 high angle.",
    `${STUDIO} Brushed and polished steel, crisp edges, realistic reflections.`),
  product("ent-instrument-range", ["ent-instrument-range"], [PUB("surgical/ent-instruments.webp")],
    "A neat flat-lay arrangement of the ear, nose and throat instruments shown in the reference catalogue photo (nasal specula, retractors, angled forceps, probes, a tongue depressor and similar), only instruments visible in the reference, each instrument keeping its real shape.",
    "Photography: overhead flat-lay on a seamless warm light-grey surface (#EEEDE9), instruments in tidy parallel rows with even spacing, soft diffused light, realistic polished stainless steel, sharp detail, 4:5 frame."),
  product("beauty-instrument-range", ["beauty-instrument-range"], [PUB("surgical/beauty-instruments.webp")],
    "A neat flat-lay of the black-finished barber and beauty instruments in the reference: a straight razor, thinning shears, hairdressing scissors, a second razor and a fine-tooth comb — the same items and the same matte-black finish.",
    "Photography: overhead flat-lay on a seamless warm light-grey surface (#EEEDE9), items laid parallel with even spacing, soft diffused light, sharp detail on blades and teeth, 4:5 frame."),
  product("hairdressing-scissors-set", ["hairdressing-scissors-set-with-pouch"], [PUB("surgical/barber-scissors-pouch.webp"), PUB("surgical/barber-scissors-set.webp")],
    "The rose-gold hairdressing scissors and matching rose-gold thinning shears from the reference, resting on their open black zip pouch (black textured leatherette with elastic holders), exactly the same scissor shapes (offset handles, finger rest), seen from a 30° overhead angle."),

  // ── Padel (Maroosh / sports) ──
  product("racket-lime", ["carbon-padel-racket-lime"], [PUB("padel/racket-lime-with-cover.webp")],
    "The carbon padel racket from the reference: black face with the bold lime-green diagonal stripe graphic, the same pattern of drilled holes, black frame and black handle with wrist cord, standing upright, its black padded protective cover standing just behind it slightly to the left."),
  product("racket-blue-splash", ["carbon-racket-blue-splash"], [PUB("padel/racket-blue-splash.webp")],
    "The carbon padel racket from the reference: black face with the light-blue paint-splash / crackle graphic, blue edge, the same drilled-hole pattern, black handle; shown upright, front view, no cover."),
  product("racket-orange-splash", ["carbon-racket-orange-splash"], [PUB("padel/racket-orange-splash.webp"), PUB("padel/racket-orange-with-cover.webp")],
    "The carbon padel racket from the references: black face with the orange paint-splash / crackle graphic, orange edge, the same drilled-hole pattern, black handle; shown upright at a slight angle beside its black protective cover lying flat."),
  product("racket-pink-splash", ["carbon-racket-pink-splash"], [PUB("padel/racket-pink-splash.webp")],
    "The carbon padel racket from the reference: black face with the pink paint-splash / crackle graphic, pink edge, the same drilled-hole pattern, black handle; shown upright, front view."),
  product("racket-pink-edge-pro", ["carbon-racket-pink-edge-pro"], [PUB("padel/racket-carbon-pink-edge-1.webp"), PUB("padel/racket-carbon-pink-edge-2.webp")],
    "The carbon racket from the references: black carbon face with grey concentric-swirl carbon graphic, bright pink edge guard and pink throat accent, triangular throat opening, black handle; shown upright, front view. Replace the large printed brand word with plain black carbon surface."),

  // ── FS Leather / footwear & boxing ──
  product("tassel-loafers-black", ["leather-tassel-loafers-black"], [PUB("footwear/tassel-loafer-black.webp"), PUB("footwear/tassel-loafer-black-2.webp")],
    "The pair of black polished calf-leather tassel loafers from the references: moc-toe apron stitching, leather tassels on a lace across the vamp, slim leather sole, low stacked heel. Composition: exactly TWO separate shoes (a left shoe and a right shoe), standing side by side and parallel, both seen from the same 3/4 front angle, with a clear gap of a few centimetres between them — the shoes never touch or overlap; each shoe has exactly one toe, one vamp with one pair of tassels, one heel. No shoe trees.",
    `${STUDIO} Rich deep-black leather with natural soft highlights and fine creasing.`),
  product("boxing-boots-red", ["leather-boxing-boots-red"], [PUB("footwear/boxing-boots-red.webp")],
    "The pair of red leather high-top boxing boots from the reference: very tall lace-up shaft reaching the shin (about three times taller than the foot is high, much taller than an ankle boot), many eyelets up the whole shaft, dark navy laces, pinkish-red leather upper with lighter red/white trim panels, thin flexible sole; Composition: exactly TWO separate boots (left and right) standing side by side and parallel, both in the same side profile facing left, with a clear gap between them — the boots never touch or overlap; each boot has one toe, one lace panel running from the toe up the shaft, one heel."),
  product("boxing-kit-gold-white", ["leather-boxing-kit-gold-white"], [PUB("sports/boxing-set-gold-white.webp"), PUB("sports/boxing-set-white.webp")],
    "The gold-and-white leather boxing kit from the first reference: a pair of lace-up boxing gloves (gold and white panels), a head guard and a groin guard in the same split gold/white design, arranged neatly together; plain surfaces with no logos."),
  product("boxing-kit-pink-blue", ["leather-boxing-kit-pink-blue"], [PUB("sports/boxing-set-pink-blue.webp")],
    "The pink-and-sky-blue leather boxing kit from the reference: pair of boxing gloves, head guard (with face opening, no mannequin face — show it empty) and groin guard, each split down the middle into a saturated HOT PINK / magenta half and a saturated SKY-BLUE / cyan half with a hard straight dividing line (no gradient, no pastel), arranged neatly together; the head guard interior is dark; plain surfaces with no logos."),

  // ── Momin Essa denim ──
  ...(["stone", "tint", "fade", "acid", "mud"] as const).map((wash) =>
    product(`jeans-${wash}`, ["straight-fit-denim-jeans"], [PUB(`garments/denim-${wash}-wash.webp`), RM("WhatsApp Image 2026-12-09 at 4.19.45 PM.jpeg")],
      `A pair of men's five-pocket straight-fit jeans made from denim in exactly the ${wash} wash shown in the first reference swatch (match its colour, fading and twill texture precisely)${wash === "acid" ? " — acid wash: dark indigo base covered all over with irregular white/light-blue marbled bleach mottling, high contrast" : ""}. Classic straight leg, contrast stitching, metal rivets and button, belt loops. The second reference only shows the straight-leg cut. Laid flat, front view, legs straight, neatly pressed.`,
      `${STUDIO} Apparel flat-lay from directly above, soft even light that shows the twill texture.`),
  ),
  product("denim-wash-stack", ["custom-wash-denim-bulk"], [PUB("garments/denim-wash-range.webp")],
    "Five neatly folded denim pieces stacked in a slightly staggered column, from top to bottom: medium indigo-blue (stone wash), dark indigo-blue (tint wash), lighter faded indigo-blue (fade wash), dark indigo with white marbled bleach mottling (acid wash), and khaki-brown (mud wash) — only these blue and brown colours, matching the reference swatches, no green, no purple; folded edges facing the camera, side light revealing the twill weave."),

  // ── Chemicals (packaging only, no labels, no product claims) ──
  product("pgr-retail-pack", ["plant-growth-regulators (powders)"], [PUB("chemicals/pgr-bottle-range.webp")],
    "One plain white HDPE wide-mouth powder bottle of the same shape as the bottles in the reference, with a white screw cap, turned so that no label is visible (completely blank white bottle), standing on a clean laboratory bench surface next to a small clear glass watch glass. No powder, no liquid, no text.",
    `${STUDIO} Clean, quiet laboratory-catalogue look.`),
  product("ga3-tablets", ["gibberellic-acid-tablet-10"], [RM("WhatsApp Image 2026-12-09 at 4.20.00 PM.jpeg")],
    "Two silver aluminium blister strips of round white effervescent tablets like those in the reference (square blister pockets, foil backing), one strip slightly overlapping the other, one tablet popped out and lying beside them. Completely plain foil with no printing, no box, no text.",
    `${STUDIO} Overhead 45° angle, crisp foil reflections.`),
  // ── Editorial scenes (homepage hero, department banners, brand story) ──
  editorial("ed-hero-still-life", "home hero", "4:5",
    "Overhead flat-lay still life on a warm ivory linen tablecloth: a pair of polished stainless-steel surgical scissors, one black leather tassel loafer, a neatly folded stack of indigo denim, and a small potted green seedling, arranged in a balanced asymmetric composition with soft long shadows from morning window light."),
  editorial("ed-surgical", "department: surgical instruments", "16:9",
    "A row of mirror-polished stainless-steel surgical instruments (forceps, scissors, needle holders) laid neatly side by side on a pale sage-green surgical cloth, close-up, soft diffused light with long highlights on the steel."),
  editorial("ed-footwear", "department: shoes & footwear", "16:9",
    "A shoemaker's workbench in a bright atelier: polished black and brown leather formal shoes on wooden shoe lasts, rolled leather hides, an awl and thread, warm afternoon light from a tall window."),
  editorial("ed-denim", "department: denim garments", "16:9",
    "Neatly folded stacks of denim jeans in five different washes from dark indigo to light stone blue, on a pale oak table, soft daylight, close-up showing the twill texture and stitching."),
  editorial("ed-agri", "department: chemicals / plant growth", "16:9",
    "Bright greenhouse at sunrise with long rows of healthy young green plants, droplets of water on leaves, golden light streaming through the glass roof, shallow depth of field."),
  editorial("ed-sports", "department: sports equipment", "16:9",
    "An empty blue padel court at golden hour seen from a low angle, a padel racket and a yellow ball resting on the court surface near the net, glass walls reflecting warm light."),
  editorial("ed-leather", "department: leather garments", "16:9",
    "A tan leather jacket on a wooden hanger against a warm off-white plaster wall in a bright tailoring studio, leather swatches and a measuring tape on a table below."),
  editorial("ed-craft", "brand story", "3:2",
    "Close-up of a craftsman's hands in a workshop polishing a stainless-steel instrument on a cotton buffing wheel, fine spark-free sheen, warm tungsten and daylight mix, workbench tools softly blurred in the background."),
  editorial("ed-export", "export / trade banner", "21:9",
    "Wide view of a modern container port at dawn with stacked shipping containers in green, yellow and white, cranes silhouetted against a soft peach sky, calm water in the foreground."),
];

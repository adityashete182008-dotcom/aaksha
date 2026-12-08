export type SuggestionCategory =
  | 'All'
  | 'Aesthetic'
  | 'Natural'
  | 'Sitting'
  | 'Standing'
  | 'Couple'
  | 'Solo'
  | 'Girls'
  | 'Boys';

export const SUGGESTION_CATEGORIES: Array<{ id: SuggestionCategory; label: string }> = [
  { id: 'All', label: 'All Ideas' },
  { id: 'Aesthetic', label: 'Aesthetic Photo' },
  { id: 'Natural', label: 'Natural Photo' },
  { id: 'Sitting', label: 'Sitting Pose' },
  { id: 'Standing', label: 'Standing Pose' },
  { id: 'Couple', label: 'Couple Pose' },
  { id: 'Solo', label: 'Solo Pose' },
  { id: 'Girls', label: 'Girls' },
  { id: 'Boys', label: 'Boys' },
];

export interface PhotoSuggestionItem {
  id: string;
  title: string;
  imageUrl: string;
  categories: Exclude<SuggestionCategory, 'All'>[];
  poseDirection: string;
  handsAndExpression: string;
  lightingMood: string;
  cameraRecipe: string;
  colorPresetName: string;
}

export const PHOTO_SUGGESTIONS: PhotoSuggestionItem[] = [
  {
    id: 'girl-aesthetic-standing-doorway',
    title: 'Carved Doorway Shadow Frame',
    imageUrl: '/poses/girl-doorway.jpg',
    categories: ['Aesthetic', 'Standing', 'Solo', 'Girls'],
    poseDirection:
      'Lean one shoulder lightly inside a textured archway or wooden frame, stepping slightly forward into a sunbeam.',
    handsAndExpression:
      'Rest fingers delicately along the doorframe edge; chin slightly lifted toward the warm light beam.',
    lightingMood: 'Chiaroscuro golden shaft cutting across dark interior background.',
    cameraRecipe: '50mm · f/2.2 · 1/320s · -0.3 EV',
    colorPresetName: 'Coral & Violet 35mm',
  },
  {
    id: 'boy-aesthetic-standing-pocket',
    title: 'Editorial Pocket Lean & Profile',
    imageUrl: '/poses/boy-editorial.jpg',
    categories: ['Aesthetic', 'Standing', 'Solo', 'Boys'],
    poseDirection:
      'Stand with weight on the rear leg, torso turned 45° away from the lens, and head rotated cleanly into side light.',
    handsAndExpression:
      'Hook one thumb cleanly into a trouser pocket while the opposite hand rests naturally near the overshirt front.',
    lightingMood: 'Hard golden hour or architectural side light sculpting jawline.',
    cameraRecipe: '50mm · f/2.0 · 1/250s · Low-to-Eye Level',
    colorPresetName: 'Cine Teal & Amber',
  },
  {
    id: 'couple-aesthetic-standing-sunset',
    title: 'Sunset Forehead & Rim Silhouette',
    imageUrl: '/poses/couple-sunset.jpg',
    categories: ['Aesthetic', 'Standing', 'Couple'],
    poseDirection:
      'Stand chest-to-chest angled 30° toward the horizon so golden light wraps cleanly around both profiles.',
    handsAndExpression:
      'One partner rests a palm softly on the other’s cheek or shoulder; eyes closed or soft smiles inches apart.',
    lightingMood: 'Backlit golden hour flare at -0.5 EV for glowing hair separation.',
    cameraRecipe: '50mm · f/2.0 · 1/400s · Low Horizon',
    colorPresetName: 'Golden Hour',
  },
  {
    id: 'boy-natural-sitting-steps',
    title: 'Urban Steps Forearm Rest',
    imageUrl: '/poses/boy-sitting.jpg',
    categories: ['Natural', 'Sitting', 'Solo', 'Boys'],
    poseDirection:
      'Sit two steps up with one knee higher than the other to create natural diagonal lines in the frame.',
    handsAndExpression:
      'Rest forearms loosely across the higher knee, fingers relaxed, looking slightly past the camera lens.',
    lightingMood: 'Evening blue-hour ambient with warm streetlamp accent.',
    cameraRecipe: '35mm · f/2.2 · 1/200s · Slightly Low Angle',
    colorPresetName: 'Crisp Editorial',
  },
  {
    id: 'couple-natural-standing-walk',
    title: 'Hand-in-Hand Stride & Laugh',
    imageUrl: '/poses/couple-walk.jpg',
    categories: ['Natural', 'Standing', 'Couple'],
    poseDirection:
      'Walk together toward or slightly past the camera at a natural pace with interlocked hands swinging gently.',
    handsAndExpression:
      'One looks toward the partner mid-laugh while the other glances warmly in stride.',
    lightingMood: 'Open daylight cobblestone lane with soft architectural depth.',
    cameraRecipe: '35mm · f/2.4 · 1/500s · Burst Mode',
    colorPresetName: 'Coral & Violet 35mm',
  },
  {
    id: 'couple-aesthetic-sitting-close',
    title: 'Cozy Seated Shoulder Lean',
    imageUrl: '/poses/couple-sitting.jpg',
    categories: ['Aesthetic', 'Sitting', 'Couple'],
    poseDirection:
      'Sit close on weathered stone steps or a cafe bench with one partner leaning her head gently onto the other’s shoulder.',
    handsAndExpression:
      'Clasp hands visibly in the foreground; keep posture curved gently inward without stiff shoulders.',
    lightingMood: 'Warm evening cafe lamp glow with creamy background bokeh.',
    cameraRecipe: '50mm · f/1.8 · 1/160s · Intimate 3/4 Crop',
    colorPresetName: 'Cine Teal & Amber',
  },
  {
    id: 'girl-natural-standing-walk',
    title: 'Warm Rim Doorway Candid Glance',
    imageUrl: '/poses/girl-candid.jpg',
    categories: ['Natural', 'Standing', 'Solo', 'Girls'],
    poseDirection:
      'Pause slightly angled in a doorway or shaded porch, turning shoulders gently toward warm side light.',
    handsAndExpression:
      'Keep arms relaxed along the frame with a subtle, unposed expression looking softly past the lens.',
    lightingMood: 'Warm directional afternoon light against deep background contrast.',
    cameraRecipe: '35mm · f/2.0 · 1/320s · Eye Level',
    colorPresetName: 'Crisp Editorial',
  },
  {
    id: 'boy-aesthetic-standing-night',
    title: 'Neon Street Silhouette & Gaze',
    imageUrl: '/poses/boy-neon.jpg',
    categories: ['Aesthetic', 'Standing', 'Solo', 'Boys'],
    poseDirection:
      'Stand off-center on the left or right Rule-of-Thirds line facing glowing city signage.',
    handsAndExpression:
      'Hold a rangefinder camera or coat collar near chest height to break up the dark torso silhouette.',
    lightingMood: 'Magenta & purple neon spill reflecting off wet pavement.',
    cameraRecipe: '50mm · f/1.4 · 1/200s · ISO 640',
    colorPresetName: 'Midnight Neon',
  },
  {
    id: 'girl-aesthetic-sitting-window',
    title: 'Golden Window Sill Silhouette',
    imageUrl: '/poses/girl-window-sill.jpg',
    categories: ['Aesthetic', 'Sitting', 'Solo', 'Girls'],
    poseDirection:
      'Sit sideways on a deep wooden window ledge with your back lightly resting against the frame and one knee raised toward the room.',
    handsAndExpression:
      'Rest one elbow on the raised knee while lifting fingertips softly to catch a loose strand of hair; keep gaze calm in side profile.',
    lightingMood: 'Warm directional side-window light with deep interior shadows.',
    cameraRecipe: '35mm · f/2.0 · 1/250s · Eye Level',
    colorPresetName: 'Golden Hour',
  },
  {
    id: 'girl-natural-sitting-cafe',
    title: 'Cafe Table Coffee Candid',
    imageUrl: '/poses/girl-cafe-table.jpg',
    categories: ['Natural', 'Sitting', 'Solo', 'Girls'],
    poseDirection:
      'Sit slightly forward on a sidewalk bistro chair, angling your torso 30° across the table with a mug and notebook as natural anchors.',
    handsAndExpression:
      'Wrap both hands loosely around a warm ceramic mug and smile softly off-camera toward natural street life.',
    lightingMood: 'Diffused overcast sidewalk daylight with soft cafe street bokeh.',
    cameraRecipe: '50mm · f/1.8 · 1/200s · Eye Level',
    colorPresetName: 'Natural',
  },
  {
    id: 'boy-natural-sitting-outdoor',
    title: 'Golden Bench Candid Glance',
    imageUrl: '/poses/boy-bench-golden.jpg',
    categories: ['Natural', 'Sitting', 'Solo', 'Boys'],
    poseDirection:
      'Sit casually on a wooden park bench angled 40° from the lens, leaning back slightly on one arm for relaxed diagonal posture.',
    handsAndExpression:
      'Keep shoulders dropped and natural; capture a genuine warm smile mid-turn right as sunset rim light catches hair and jawline.',
    lightingMood: 'Warm sunset backlight with soft foliage and sky negative space.',
    cameraRecipe: '85mm · f/2.0 · 1/500s · Eye Level',
    colorPresetName: 'Golden Hour',
  },
  {
    id: 'couple-natural-sitting-bench',
    title: 'Park Bench Whisper Candid',
    imageUrl: '/poses/couple-bench-whisper.jpg',
    categories: ['Natural', 'Sitting', 'Couple'],
    poseDirection:
      'Sit angled closely toward each other on a shaded wooden park bench rather than facing straight forward at the camera.',
    handsAndExpression:
      'Capture real mid-conversation laughter—one partner gesturing casually while the other rests a hand lightly on their sleeve.',
    lightingMood: 'Dappled afternoon tree canopy shade with soft park path bokeh.',
    cameraRecipe: '50mm · f/2.2 · 1/250s · Eye Level',
    colorPresetName: 'Natural',
  },
  {
    id: 'girl-aesthetic-standing-overshoulder',
    title: 'Over-the-Shoulder Hair Tuck',
    imageUrl: '/poses/girl-over-shoulder.jpg',
    categories: ['Aesthetic', 'Standing', 'Solo', 'Girls'],
    poseDirection:
      'Walk slightly down a sunlit lane angled 45° away from the lens, then rotate only your head and chin back over one shoulder.',
    handsAndExpression:
      'Lift one hand lightly to tuck hair behind your ear so the bent elbow creates a clean editorial triangle.',
    lightingMood: 'Backlit golden hour rim glow illuminating hair strands and cheek edge.',
    cameraRecipe: '50mm · f/1.8 · 1/400s · Eye Level',
    colorPresetName: 'Golden Hour',
  },
  {
    id: 'girl-aesthetic-standing-shadows',
    title: 'Sunlit Plaster Wall Shadow Lean',
    imageUrl: '/poses/girl-mirror-editorial.jpg',
    categories: ['Aesthetic', 'Standing', 'Solo', 'Girls'],
    poseDirection:
      'Lean one shoulder lightly against a textured plaster wall where afternoon window blinds cast geometric shadow lines.',
    handsAndExpression:
      'Lift chin subtly toward the warm light beam and keep fingers relaxed near your collar or pocket edge.',
    lightingMood: 'Hard directional afternoon sunlight with graphic venetian-blind stripes.',
    cameraRecipe: '50mm · f/2.0 · 1/320s · -0.3 EV',
    colorPresetName: 'Coral & Violet 35mm',
  },
  {
    id: 'girl-natural-standing-meadow',
    title: 'Meadow Golden Hour Stride',
    imageUrl: '/poses/girl-field-twirl.jpg',
    categories: ['Natural', 'Standing', 'Solo', 'Girls'],
    poseDirection:
      'Walk slowly through tall golden grass in a flowing linen dress, turning mid-stride toward the side light for natural fabric movement.',
    handsAndExpression:
      'Let fingertips brush gently across the tall grass tops while laughing candidly over your shoulder.',
    lightingMood: 'Warm sunset haze backlighting hair and linen texture.',
    cameraRecipe: '35mm · f/2.0 · 1/640s · Burst Mode',
    colorPresetName: 'Golden Hour',
  },
  {
    id: 'girl-aesthetic-sitting-floor',
    title: 'Cross-Legged Studio Floor Sit',
    imageUrl: '/poses/girl-floor-crossleg.jpg',
    categories: ['Aesthetic', 'Sitting', 'Solo', 'Girls'],
    poseDirection:
      'Sit cross-legged diagonally on a sunlit wooden loft floor rather than square-on to keep hip and shoulder lines dynamic.',
    handsAndExpression:
      'Plant one hand gently on the floor behind you for balance while the other rests softly along your shin or knee.',
    lightingMood: 'Soft side window fill across warm wood grain and quiet shadows.',
    cameraRecipe: '50mm · f/1.8 · 1/200s · Low Seated Eye Level',
    colorPresetName: 'Crisp Editorial',
  },
  {
    id: 'boy-natural-standing-wall',
    title: 'Brick Alley Ankle-Cross Lean',
    imageUrl: '/poses/boy-wall-lean.jpg',
    categories: ['Natural', 'Standing', 'Solo', 'Boys'],
    poseDirection:
      'Rest one shoulder casually against a textured brick alley wall and cross one ankle over the other to break up a stiff stance.',
    handsAndExpression:
      'Tuck one hand loosely into a jacket pocket while the other hangs relaxed; look calmly down the alley past the lens.',
    lightingMood: 'Soft overcast street light preserving crisp brick and denim texture.',
    cameraRecipe: '50mm · f/2.0 · 1/250s · Full-Body Framing',
    colorPresetName: 'Crisp Editorial',
  },
  {
    id: 'boy-aesthetic-standing-rooftop',
    title: 'Rooftop Blazer Over-Shoulder',
    imageUrl: '/poses/boy-jacket-shoulder.jpg',
    categories: ['Aesthetic', 'Standing', 'Solo', 'Boys'],
    poseDirection:
      'Stand near a rooftop railing angled 35° to the skyline, shooting slightly from below eye level for confident hero proportions.',
    handsAndExpression:
      'Hook a tailored blazer cleanly over one shoulder with two fingers while keeping the opposite arm relaxed along your side.',
    lightingMood: 'Twilight blue-hour sky balanced against warm city skyline bokeh.',
    cameraRecipe: '50mm · f/1.8 · 1/160s · ISO 500',
    colorPresetName: 'Cine Teal & Amber',
  },
  {
    id: 'boy-aesthetic-sitting-curb',
    title: 'Low-Angle Urban Curb Squat',
    imageUrl: '/poses/boy-crouch-street.jpg',
    categories: ['Aesthetic', 'Sitting', 'Solo', 'Boys'],
    poseDirection:
      'Crouch low along a wet city curb with staggered feet so one knee sits higher, framed from a low street-level camera angle.',
    handsAndExpression:
      'Rest one forearm loosely across the knee with relaxed curved fingers and gaze calmly off-frame toward city storefronts.',
    lightingMood: 'Blue-hour dusk reflections with warm neon storefront spill behind.',
    cameraRecipe: '35mm · f/2.0 · 1/200s · Low Curb Angle',
    colorPresetName: 'Midnight Neon',
  },
  {
    id: 'boy-natural-sitting-cafe',
    title: 'Window Booth Espresso Candid',
    imageUrl: '/poses/boy-cafe-reading.jpg',
    categories: ['Natural', 'Sitting', 'Solo', 'Boys'],
    poseDirection:
      'Sit comfortably inside a wood-trimmed cafe booth next to a tall street window, leaning one forearm lightly onto the table.',
    handsAndExpression:
      'Hold an espresso cup naturally near chest height and look thoughtfully out the glass toward passing street light.',
    lightingMood: 'Clean directional window light sculpting side-profile highlights.',
    cameraRecipe: '50mm · f/1.8 · 1/160s · Eye Level',
    colorPresetName: 'Natural',
  },
  {
    id: 'couple-aesthetic-standing-backhug',
    title: 'Twilight Overlook Back Embrace',
    imageUrl: '/poses/couple-back-hug.jpg',
    categories: ['Aesthetic', 'Standing', 'Couple'],
    poseDirection:
      'Stand close on a misty mountain overlook with one partner wrapping arms gently from behind while both lean slightly inward.',
    handsAndExpression:
      'Clasp hands softly across the waist with eyes peacefully closed and chins tilted warmly toward each other.',
    lightingMood: 'Soft twilight horizon mist with subtle warm edge light on hair.',
    cameraRecipe: '50mm · f/1.8 · 1/250s · Medium 3/4 Crop',
    colorPresetName: 'Cine Teal & Amber',
  },
];

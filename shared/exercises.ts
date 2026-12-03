// mode is each exercise's natural default, not a rule.

export const EXERCISE_CATEGORIES = {
  push: 'Upper body – push',
  pull: 'Upper body – pull',
  legs: 'Lower body',
  core: 'Core',
  cardio: 'Cardio & full body',
  mobility: 'Mobility & warm-up',
  equipment: 'With equipment'
} as const

export type ExerciseCategory = keyof typeof EXERCISE_CATEGORIES

export const EXERCISE_MODES = ['time', 'reps'] as const

export type ExerciseMode = typeof EXERCISE_MODES[number]

export type Exercise = Readonly<{
  key: string
  name: string
  category: ExerciseCategory
  mode: ExerciseMode
  description: string
}>

export const EXERCISES: readonly Exercise[] = [
  { key: 'push-up', name: 'Push-up', category: 'push', mode: 'reps', description: 'Hands under shoulders, body in one line, lower chest to the floor and press back up.' },
  { key: 'wall-push-up', name: 'Wall push-up', category: 'push', mode: 'reps', description: 'Stand facing a wall, hands at shoulder height, bend the elbows to bring the chest close, then press back.' },
  { key: 'incline-push-up', name: 'Incline push-up', category: 'push', mode: 'reps', description: 'Hands on a bench or step higher than the feet, lower the chest to the edge and press back up.' },
  { key: 'knee-push-up', name: 'Knee push-up', category: 'push', mode: 'reps', description: 'Knees on the floor, body straight from head to hips, lower the chest and press back up.' },
  { key: 'decline-push-up', name: 'Decline push-up', category: 'push', mode: 'reps', description: 'Feet up on a step, hands on the floor, lower the chest with a tight core and press back up.' },
  { key: 'wide-push-up', name: 'Wide push-up', category: 'push', mode: 'reps', description: 'Hands wider than the shoulders, lower the chest to the floor and press back up.' },
  { key: 'diamond-push-up', name: 'Diamond push-up', category: 'push', mode: 'reps', description: 'Thumbs and index fingers touch under the chest, keep the elbows close as you lower and press up.' },
  { key: 'side-to-side-push-up', name: 'Side-to-side push-up', category: 'push', mode: 'reps', description: 'Shift the chest over one hand as you lower, press up, then repeat to the other side.' },
  { key: 'single-leg-push-up', name: 'Single-leg push-up', category: 'push', mode: 'reps', description: 'Perform a push-up while lifting one leg a few inches off the floor, then switch legs.' },
  { key: 'pike-push-up', name: 'Pike push-up', category: 'push', mode: 'reps', description: 'Hips high in an inverted V, bend the elbows to lower the head toward the floor and press back up.' },
  { key: 'hindu-push-up', name: 'Hindu push-up', category: 'push', mode: 'reps', description: 'From downward dog, swoop the chest low and forward into upward dog, then push the hips back up.' },
  { key: 'clap-push-up', name: 'Clap push-up', category: 'push', mode: 'reps', description: 'Press up hard enough to lift the hands off the floor, clap at the top and land softly.' },
  { key: 'triceps-dip', name: 'Triceps dip', category: 'push', mode: 'reps', description: 'Hands on the edge of a chair behind you, bend the elbows to lower the hips, then press back up.' },
  { key: 'dip', name: 'Dip', category: 'push', mode: 'reps', description: 'Support yourself on parallel bars or two sturdy chairs, lower until the upper arms are parallel, press up.' },

  { key: 'inverted-row', name: 'Inverted row', category: 'pull', mode: 'reps', description: 'Lie under a sturdy table, grip its edge and pull the chest up while keeping the body straight.' },
  { key: 'doorway-row', name: 'Doorway row', category: 'pull', mode: 'reps', description: 'Grip a door frame, lean back with straight arms, then pull the chest toward the hands.' },
  { key: 'seated-towel-row', name: 'Seated towel row', category: 'pull', mode: 'reps', description: 'Sit with legs extended, loop a towel around both feet and pull the elbows back against the feet.' },
  { key: 'back-widow', name: 'Back widow', category: 'pull', mode: 'reps', description: 'Lie on the back, elbows dug into the floor, squeeze the shoulder blades to lift the upper back.' },
  { key: 'prone-y-raise', name: 'Prone Y raise', category: 'pull', mode: 'reps', description: 'Lie face down, lift straight arms into a Y with thumbs up, squeeze the shoulder blades, lower slowly.' },
  { key: 'reverse-snow-angel', name: 'Reverse snow angel', category: 'pull', mode: 'reps', description: 'Lie face down, sweep straight arms from the hips up overhead and back without touching the floor.' },
  { key: 'superman', name: 'Superman', category: 'pull', mode: 'time', description: 'Lie face down, lift the arms, chest and legs off the floor and hold the position steady.' },
  { key: 'alternating-superman', name: 'Alternating superman', category: 'pull', mode: 'reps', description: 'Lie face down, lift the right arm and left leg, lower, then switch sides in a slow rhythm.' },
  { key: 'dead-hang', name: 'Dead hang', category: 'pull', mode: 'time', description: 'Hang from a pull-up bar with straight arms and relaxed shoulders, gripping tight.' },
  { key: 'negative-pull-up', name: 'Negative pull-up', category: 'pull', mode: 'reps', description: 'Start with the chin over the bar, lower the body slowly until the arms are straight, then reset.' },

  { key: 'squat', name: 'Squat', category: 'legs', mode: 'reps', description: 'Feet shoulder-width apart, chest up, sit back until the thighs are parallel to the floor, then stand.' },
  { key: 'chair-squat', name: 'Chair squat', category: 'legs', mode: 'reps', description: 'Sit down onto a chair with control, lean the chest slightly forward and stand back up.' },
  { key: 'sumo-squat', name: 'Sumo squat', category: 'legs', mode: 'reps', description: 'Wide stance with the toes turned out, sit back and down while keeping the chest lifted.' },
  { key: 'pistol-squat', name: 'Pistol squat', category: 'legs', mode: 'reps', description: 'Stand on one leg, extend the other forward, squat down until the hamstring meets the calf, stand up.' },
  { key: 'wall-sit', name: 'Wall sit', category: 'legs', mode: 'time', description: 'Back flat against a wall, slide down until the thighs are parallel to the floor and hold.' },
  { key: 'forward-lunge', name: 'Forward lunge', category: 'legs', mode: 'reps', description: 'Step forward, lower until both knees are at 90 degrees, push back up through the front heel.' },
  { key: 'reverse-lunge', name: 'Reverse lunge', category: 'legs', mode: 'reps', description: 'Step backward, lower until both knees are at 90 degrees, push back up through the front heel.' },
  { key: 'walking-lunge', name: 'Walking lunge', category: 'legs', mode: 'reps', description: 'Lunge forward, bring the back leg through into the next lunge, keep the torso upright.' },
  { key: 'lateral-lunge', name: 'Lateral lunge', category: 'legs', mode: 'reps', description: 'Step wide to the side, sit the hips back over the bent leg, keep the other leg straight.' },
  { key: 'curtsy-lunge', name: 'Curtsy lunge', category: 'legs', mode: 'reps', description: 'Step one foot diagonally behind the other, lower the back knee toward the floor, then stand.' },
  { key: 'split-squat', name: 'Split squat', category: 'legs', mode: 'reps', description: 'Stand in a staggered stance, lower the back knee toward the floor and push back up.' },
  { key: 'glute-bridge', name: 'Glute bridge', category: 'legs', mode: 'reps', description: 'Lie on the back, feet flat near the hips, squeeze the glutes to lift the hips, then lower slowly.' },
  { key: 'single-leg-glute-bridge', name: 'Single-leg glute bridge', category: 'legs', mode: 'reps', description: 'From bridge position, extend one leg, then lift the hips on the other leg and lower slowly.' },
  { key: 'single-leg-deadlift', name: 'Single-leg deadlift', category: 'legs', mode: 'reps', description: 'Hinge forward on one leg, extend the other leg behind you, keep the back flat, then stand.' },
  { key: 'good-morning', name: 'Good morning', category: 'legs', mode: 'reps', description: 'Hands behind the head, hinge forward at the hips with a flat back until the torso is near parallel.' },
  { key: 'calf-raise', name: 'Calf raise', category: 'legs', mode: 'reps', description: 'Rise onto the toes, pause at the top, then lower the heels back down with control.' },
  { key: 'side-lying-leg-raise', name: 'Side-lying leg raise', category: 'legs', mode: 'reps', description: 'Lie on the side, lift the top leg to hip height without rolling the hips, then lower.' },
  { key: 'side-lying-inner-thigh-lift', name: 'Side-lying inner thigh lift', category: 'legs', mode: 'reps', description: 'Lie on the side, cross the top leg over, lift the bottom leg and lower slowly.' },
  { key: 'clamshell', name: 'Clamshell', category: 'legs', mode: 'reps', description: 'Lie on the side, knees bent, keep the feet together and open the top knee, then close.' },
  { key: 'donkey-kick', name: 'Donkey kick', category: 'legs', mode: 'reps', description: 'On hands and knees, bend one knee 90 degrees, lift it up and back, then lower.' },

  { key: 'plank', name: 'Plank', category: 'core', mode: 'time', description: 'Rest on the forearms and toes, elbows under the shoulders, keep the body in one straight line.' },
  { key: 'high-plank', name: 'High plank', category: 'core', mode: 'time', description: 'Hold the top of a push-up with the arms straight, wrists under the shoulders, body in one line.' },
  { key: 'knee-plank', name: 'Knee plank', category: 'core', mode: 'time', description: 'Forearm plank on the knees, body straight from head to knees, brace the core.' },
  { key: 'side-plank', name: 'Side plank', category: 'core', mode: 'time', description: 'Prop on one forearm, stack the feet, lift the hips so the body forms a straight line and hold.' },
  { key: 'side-plank-hip-dip', name: 'Side plank hip dip', category: 'core', mode: 'reps', description: 'From side plank, lower the hip toward the floor, then lift it back up on each side.' },
  { key: 'plank-shoulder-tap', name: 'Plank shoulder tap', category: 'core', mode: 'reps', description: 'In high plank, lift one hand to tap the opposite shoulder without rocking the hips, alternate.' },
  { key: 'plank-up-down', name: 'Plank up-down', category: 'core', mode: 'reps', description: 'Move from forearm plank to high plank one arm at a time, then back down, keep hips level.' },
  { key: 'hollow-hold', name: 'Hollow hold', category: 'core', mode: 'time', description: 'Lie on the back, press the lower back into the floor, lift the shoulders and legs, hold.' },
  { key: 'v-sit', name: 'V-sit', category: 'core', mode: 'time', description: 'Balance on the sit bones with the legs and torso lifted in a V, arms forward, and hold.' },
  { key: 'l-sit', name: 'L-sit', category: 'core', mode: 'time', description: 'Support the body on the hands, legs straight out in front parallel to the floor, hold.' },
  { key: 'reverse-plank', name: 'Reverse plank', category: 'core', mode: 'time', description: 'Sit with the hands behind you, lift the hips so the body is straight from shoulders to heels.' },
  { key: 'flutter-kicks', name: 'Flutter kicks', category: 'core', mode: 'time', description: 'Lie on the back, hands under the glutes, kick straight legs up and down in small alternating motions.' },
  { key: 'crunch', name: 'Crunch', category: 'core', mode: 'reps', description: 'Lie on the back, knees bent, curl the shoulders off the floor and lower with control.' },
  { key: 'sit-up', name: 'Sit-up', category: 'core', mode: 'reps', description: 'Lie on the back, knees bent, sit all the way up toward the knees, then lower slowly.' },
  { key: 'reverse-crunch', name: 'Reverse crunch', category: 'core', mode: 'reps', description: 'Lie on the back, lift the hips and curl the knees toward the chest, then lower slowly.' },
  { key: 'bicycle-crunch', name: 'Bicycle crunch', category: 'core', mode: 'reps', description: 'Lie on the back, bring the opposite elbow to the opposite knee while extending the other leg.' },
  { key: 'v-up', name: 'V-up', category: 'core', mode: 'reps', description: 'Lie flat, lift the legs and torso together and reach the hands to the toes, then lower slowly.' },
  { key: 'leg-raise', name: 'Leg raise', category: 'core', mode: 'reps', description: 'Lie on the back, raise straight legs to vertical, then lower them slowly without arching the back.' },
  { key: 'russian-twist', name: 'Russian twist', category: 'core', mode: 'reps', description: 'Sit with the knees bent and feet lifted, rotate the torso side to side with the hands together.' },
  { key: 'dead-bug', name: 'Dead bug', category: 'core', mode: 'reps', description: 'Lie on the back, arms up, extend the opposite arm and leg toward the floor, then switch sides.' },
  { key: 'bird-dog', name: 'Bird dog', category: 'core', mode: 'reps', description: 'On hands and knees, extend the opposite arm and leg, hold a moment, then switch sides.' },
  { key: 'pelvic-tilt', name: 'Pelvic tilt', category: 'core', mode: 'reps', description: 'Lie on the back, knees bent, flatten the lower back into the floor by tilting the pelvis.' },

  { key: 'jumping-jack', name: 'Jumping jack', category: 'cardio', mode: 'time', description: 'Jump the feet wide while raising the arms overhead, then jump back to the starting position.' },
  { key: 'star-jack', name: 'Star jack', category: 'cardio', mode: 'time', description: 'From a slight squat, jump and spread the arms and legs into a star shape, then land softly.' },
  { key: 'burpee', name: 'Burpee', category: 'cardio', mode: 'time', description: 'Squat down, kick the feet back to a plank, jump the feet in, stand and jump with the arms overhead.' },
  { key: 'squat-jump', name: 'Squat jump', category: 'cardio', mode: 'time', description: 'Squat down, jump as high as possible, land softly with bent knees and go straight into the next rep.' },
  { key: 'jump-lunge', name: 'Jump lunge', category: 'cardio', mode: 'time', description: 'From a lunge, jump and switch legs in the air, landing in a lunge on the other side.' },
  { key: 'skater-jump', name: 'Skater jump', category: 'cardio', mode: 'time', description: 'Leap sideways from one leg to the other, swinging the arms and landing softly.' },
  { key: 'high-knees', name: 'High knees', category: 'cardio', mode: 'time', description: 'Run in place, driving the knees up to hip height, pumping the arms.' },
  { key: 'butt-kicks', name: 'Butt kicks', category: 'cardio', mode: 'time', description: 'Jog in place, kicking the heels up toward the glutes with each step.' },
  { key: 'jog-in-place', name: 'Jog in place', category: 'cardio', mode: 'time', description: 'Run lightly in place, landing on the balls of the feet, at an easy steady pace.' },
  { key: 'mountain-climber', name: 'Mountain climber', category: 'cardio', mode: 'time', description: 'In high plank, drive the knees toward the chest one at a time in a running motion.' },
  { key: 'plank-jack', name: 'Plank jack', category: 'cardio', mode: 'time', description: 'In high plank, jump the feet out wide and back together while keeping the hips level.' },
  { key: 'bear-crawl', name: 'Bear crawl', category: 'cardio', mode: 'time', description: 'On hands and feet with the knees off the floor, step the opposite hand and foot forward.' },
  { key: 'crab-walk', name: 'Crab walk', category: 'cardio', mode: 'time', description: 'Sit with the hands behind you, lift the hips and walk on hands and feet, back first.' },
  { key: 'shadow-boxing', name: 'Shadow boxing', category: 'cardio', mode: 'time', description: 'Stay light on the feet and throw punches in the air, mixing jabs, crosses and hooks.' },

  { key: 'arm-circles', name: 'Arm circles', category: 'mobility', mode: 'time', description: 'Extend the arms out to the sides and circle them forward, then backward, gradually wider.' },
  { key: 'leg-swings', name: 'Leg swings', category: 'mobility', mode: 'time', description: 'Hold a wall for balance, swing one leg forward and back with a straight knee, then switch legs.' },
  { key: 'hip-circles', name: 'Hip circles', category: 'mobility', mode: 'time', description: 'Hands on the hips, feet shoulder-width apart, circle the hips widely in one direction, then reverse.' },
  { key: 'torso-twist', name: 'Torso twist', category: 'mobility', mode: 'time', description: 'Stand with feet hip-width apart, rotate the upper body side to side with loose arms.' },
  { key: 'inchworm', name: 'Inchworm', category: 'mobility', mode: 'time', description: 'Fold forward, walk the hands out to a plank, then walk the feet back up and stand.' },
  { key: 'cat-cow', name: 'Cat-cow', category: 'mobility', mode: 'time', description: 'On hands and knees, alternate between arching the back and rounding it with the breath.' },
  { key: 'downward-dog', name: 'Downward dog', category: 'mobility', mode: 'time', description: 'From hands and feet, lift the hips up and back, press the chest toward the thighs.' },
  { key: 'cobra', name: 'Cobra', category: 'mobility', mode: 'time', description: 'Lie face down, palms under the shoulders, press up and lift the chest while the hips stay down.' },
  { key: 'hip-flexor-stretch', name: 'Hip flexor stretch', category: 'mobility', mode: 'time', description: 'Kneel on one knee with the other foot forward, tuck the pelvis and shift the hips gently forward.' },
  { key: 'hamstring-stretch', name: 'Hamstring stretch', category: 'mobility', mode: 'time', description: 'Sit with one leg straight and the other foot to the inner thigh, reach forward with a flat back.' },
  { key: 'quad-stretch', name: 'Quad stretch', category: 'mobility', mode: 'time', description: 'Stand on one leg, grab the other ankle behind you and pull the heel toward the glute.' },
  { key: 'figure-four-stretch', name: 'Figure-four stretch', category: 'mobility', mode: 'time', description: 'Lie on the back, cross one ankle over the opposite thigh and pull the leg toward the chest.' },

  { key: 'biceps-curl', name: 'Biceps curl', category: 'equipment', mode: 'reps', description: 'Stand tall, elbows pinned to the sides, curl the weights up and lower them slowly.' },
  { key: 'dumbbell-shoulder-press', name: 'Dumbbell shoulder press', category: 'equipment', mode: 'reps', description: 'Hold the weights at shoulder height, press overhead until the arms are straight, lower slowly.' },
  { key: 'lateral-raise', name: 'Lateral raise', category: 'equipment', mode: 'reps', description: 'With weights at the sides, raise the arms out to shoulder height, then lower slowly.' },
  { key: 'triceps-extension', name: 'Triceps extension', category: 'equipment', mode: 'reps', description: 'Hold a weight overhead with both hands, bend the elbows to lower it behind the head, extend.' },
  { key: 'dumbbell-row', name: 'Dumbbell row', category: 'equipment', mode: 'reps', description: 'Hinge over with a flat back, one hand on a bench, pull the weight to the hip and lower slowly.' },
  { key: 'goblet-squat', name: 'Goblet squat', category: 'equipment', mode: 'reps', description: 'Hold a kettlebell or dumbbell at the chest, squat down with the elbows inside the knees, stand up.' },
  { key: 'kettlebell-swing', name: 'Kettlebell swing', category: 'equipment', mode: 'time', description: 'Hinge the hips back, snap them forward to swing the bell to chest height, let it swing back.' },
  { key: 'band-pull-apart', name: 'Band pull-apart', category: 'equipment', mode: 'reps', description: 'Hold a band with straight arms at shoulder height, pull it apart to the chest, return slowly.' },
  { key: 'pull-up', name: 'Pull-up', category: 'equipment', mode: 'reps', description: 'Hang with an overhand grip, pull the chin over the bar, then lower with control.' },
  { key: 'chin-up', name: 'Chin-up', category: 'equipment', mode: 'reps', description: 'Hang with an underhand grip, pull the chin over the bar, then lower with control.' },
  { key: 'step-up', name: 'Step-up', category: 'equipment', mode: 'reps', description: 'Step onto a sturdy step or low bench, drive through the heel to stand, lower with control.' }
]

const exerciseByKey = new Map(EXERCISES.map(exercise => [exercise.key, exercise]))

export const getExercise = (key: string): Exercise | undefined => exerciseByKey.get(key)

export const DEFAULT_EXERCISES = { reps: 10, timeSeconds: 30 } as const

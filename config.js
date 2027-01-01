// Every number that affects how the game plays.
// Distances are in meters, times in seconds, angles in degrees.
// Change a number, save, and refresh the page.

const CONFIG = {
  // Mechanics that can be switched on and off in the test menu.
  toggles: {},

  map: "corridor",        // the level that is picked the first time someone plays

  player: {
    speedUpTime: 0.35,    // higher = slower to pick up speed, up to walkSpeed below
    slowDownTime: 0.25,   // higher = slower to lose speed
    turnTime: 0.12,       // higher = slower to turn to a new direction
    width: 0.5,           // shoulder to shoulder
    depth: 0.3,           // front to back
    height: 1.75,
    radius: 0.25,         // how close your center can get to a wall or person
  },

  // Up to walkSpeed you are quick and nimble. Above it, speed builds slowly and
  // you turn wider the faster you go.
  momentum: {
    topSpeed: 3.6,        // meters per second with the stick pushed all the way
    walkSpeed: 1.8,       // you get this fast quickly
    buildTime: 4,         // time to build from walkSpeed to topSpeed
    turnSpeedWalking: 300, // degrees per second at walkSpeed and below
    turnSpeedAtTop: 40,   // degrees per second at topSpeed; lower = wider turns
    sharpTurnSlowdown: 1, // how much steering away from where you're heading slows you; 0 = not at all
  },

  // How everyone's legs look. This doesn't change how anyone moves.
  legs: {
    length: 0.47,         // part of the body's height (0 to 1)
    stepLength: 0.7,      // at an ordinary walk (1.2 meters per second); faster = longer steps
    maxSwing: 30,         // furthest a leg swings forward or back
  },

  stick: {
    radius: 80,           // screen pixels from the center to full speed
    deadZone: 0.08,       // part of the stick (0 to 1) that does nothing
  },

  // The shoulder slide: turning sideways to fit through a narrow gap.
  slide: {
    width: 0.3,           // how narrow you get; normally you are 0.5
    time: 0.8,            // how long one slide takes, with turning there and back
    turnTime: 0.1,        // how long turning sideways takes, and turning back
    recharge: 1.5,        // wait after a slide before the next one
  },

  camera: {
    distance: 4,          // how far behind you
    height: 2.8,
    lookAhead: 3,         // how far in front of you the camera aims
    swingSpeed: 50,       // fastest it swings around behind you, degrees per second
    sharpTurnAngle: 70,   // when you face this far away from the camera, it catches up fast
    sharpSwingSpeed: 180, // fastest it swings while catching up, degrees per second
    sharpSwingTime: 0.35, // higher = catches up more gently
    swingSmoothing: 0.12, // higher = the swing starts and stops more softly
    fieldOfView: 60,      // up-down viewing angle
    minSideView: 45,      // smallest left-right viewing angle, for upright phones
    topDownHeight: 16,
  },

  bump: {
    hardSpeed: 1.5,       // closing speed (meters per second) that counts as the hardest hit
    maxSpeedLoss: 0.9,    // part of your speed (0 to 1) lost in the hardest hit
    lightHitForgiveness: 2, // higher = light brushes cost less; 1 = no forgiveness
    stumbleTime: 1,       // longest time before you can speed up again; less for smaller losses
    // How the bodies react. This is only for looks.
    knockAngle: 30,       // how far your body tips away in the hardest hit
    twistAngle: 20,       // how far your shoulders twist in the hardest hit
    otherReaction: 1,     // how much the other person reacts; 0 = not at all, 1 = as much as you
    reactionTime: 0.6,    // how long getting knocked and recovering takes
  },

  crowd: {
    people: 130,
    clearStart: 4,        // nobody begins closer to you than this
  },

  // How a normal person in the crowd walks.
  walker: {
    minSpeed: 0.8,        // each person gets their own speed between these two
    maxSpeed: 1.7,
    speedChangeTime: 0.4, // higher = slower to speed up and slow down
    turnTime: 0.25,       // higher = slower to turn
    keepToSide: 0.75,     // 1 = always on their own side, 0 = anywhere
    moveSidewaysEvery: 6, // average time between picking a new spot across the corridor
    sidewaysAngle: 20,    // how sharply they move sideways to it
    crossChance: 0.12,    // chance (0 to 1) that they cross to the other side instead
    crossAngle: 65,       // how sharply they cross; 90 = straight across
    lookAheadTime: 2,     // how early they see a collision coming
    dodgeAngle: 60,       // sharpest turn they make to avoid someone
    personalSpace: 0.15,  // gap they try to leave between bodies
    avoidYou: 0.4,        // 0 = ignore you, 1 = avoid you as much as each other
    width: 0.5,
    depth: 0.3,
    height: 1.7,
    radius: 0.25,
  },

  // Some of the crowd walks in loose bunches.
  // Everything not listed here works as in "walker" above.
  clumps: {
    share: 0.6,           // part of the crowd (0 to 1) that walks in bunches
    size: 4,              // people in a bunch
    sizeVariation: 1,     // up to this many more or fewer
    width: 3.5,           // how far a bunch spreads across the corridor
    depth: 2,             // how far it spreads from front to back
    speed: 1.0,           // how fast a bunch walks
    speedVariation: 0.15, // up to this much faster or slower
    shiftEvery: 3,        // average time before someone moves to a new place in the bunch
    shiftAngle: 35,       // how sharply they walk sideways to it
    waitSpeed: 0.7,       // slowest someone walks to let their bunch catch up, as part of its speed (0 to 1)
    avoidYou: 0.15,       // like avoidYou above; lower = the bunch parts less for you
  },

  // Low blocks down the middle of the corridor.
  kiosks: {
    width: 2.5,
    length: 4.5,          // along the corridor
    lengthVariation: 1.5, // up to this much longer or shorter
    gap: 11,              // open floor between two kiosks
    gapVariation: 3,      // up to this much more or less
    height: 1.1,
    firstAt: 10,          // open floor after the start
    clearEnd: 5,          // open floor before the door
    layout: 1,            // change this number for a different arrangement
    crowdSeesAt: 6,       // how far ahead people start walking around one
  },

  corridor: {
    length: 110,          // from the start to the wall with the door
    behindStart: 10,      // extra corridor behind the start
    width: 8,
    wallHeight: 3,
  },

  // The way to the gift shop. Its shape is in giftshop.js. Kiosks and the door use the
  // numbers of the corridor.
  giftShop: {
    people: 150,          // walking around, not counting the line
    shortWay: 0.8,        // part of the people going your way (0 to 1) who take the short way
                          // past the line; of those coming toward you, the rest do
    peopleInLine: 6,      // at the coffee shop
    lineSpacing: 0.9,     // from one person in line to the next; 0.9 leaves a 0.4 gap
    planterHeight: 0.8,
    doorWidth: 5,
    wallHeight: 4,        // well above the camera, so the top edge shows where a wall turns
    trimHeight: 0.35,     // the dark band along the floor and the top of the walls
    // The camera turns toward where the path goes before you get to a bend. This doesn't
    // steer you: you keep walking the way you were until you move the stick.
    bendLookAhead: 9,     // how far ahead it looks; higher = turns earlier
    bendLookBehind: 8,    // how far past a bend it keeps helping
    bendMostTurn: 60,     // the most it turns away from where you walk, in degrees
    bendTurnTime: 0.5,    // higher = turns more gently
    bendAlignTime: 0.4,   // after a bend: how long until up on the stick matches the screen again
  },

  // The food court. The shape of the room is in foodcourt.js.
  foodCourt: {
    size: 72,             // how wide and how long the room is
    walkway: 7,           // open floor along the edges of the room
    entranceWidth: 14,
    entranceLength: 30,   // from the start to the room
    wallHeight: 4,
    goalSize: 4,          // the green square you have to reach
    barWidth: 2.6,
    stoolSpacing: 1.3,
    tableRadius: 0.6,     // round tables
    longTableLength: 2.2,
    tableSpacing: 2.9,    // between two tables in a group; 2.9 leaves 0.5 between the chairs
    groupSpacing: 8,      // between the middles of two groups of tables
    planterSpacing: 13,
    planterGap: 3.2,
  },

  // The green door in the far wall. Walking through it finishes the run.
  door: {
    width: 2.8,
    height: 2.3,
    x: 0,                 // 0 = middle of the wall, negative = left, positive = right
    clearSpace: 4,        // the crowd stays out of this much floor in front of the door
  },

  // How loud each sound is, from 0 (off) to 1.
  sound: {
    volume: 0.6,          // everything together
    titleMusic: 0.5,      // on the start and finish screen
    gameMusic: 0.3,       // during a run
    footsteps: 0.25,      // yours, at top speed; quieter when you walk slowly
    bumps: 0.9,           // the hardest hit; quieter for lighter ones
    complaints: 0.4,      // someone you bumped into, in the hardest hit
    complainAbove: 0.1,   // how hard a hit must be (0 to 1) before they complain
    crowdFootsteps: 0.12, // someone right next to you; quieter further away
    crowdFootstepsFrom: 4, // only this many of the nearest people have footsteps
    murmur: 0.13,         // someone right next to you; quieter further away
    murmurEvery: 4,       // average time before someone near you says something again
    murmurVoices: 3,      // most people talking at the same time
    hearingDistance: 7,   // how far away you can hear people
    button: 0.3,
    finish: 0.35,
  },

  keys: {
    topDown: "t",
    slide: " ",           // the space bar
  },
};

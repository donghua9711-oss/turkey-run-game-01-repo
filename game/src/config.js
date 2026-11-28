// Gobble Dash — tuning constants. Every gameplay number lives here so the
// feel can be tuned in one place (values in pixels and seconds).

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 622;

// The run: Bram must cover GOAL_M metres to reach the Pardon Podium.
export const GOAL_M = 1000;
export const PX_PER_M = 24;

// Turkey movement (platformer feel core: coyote time, jump buffer, variable
// jump height, heavier fall gravity, apex hang).
export const GRAVITY_RISE = 2500;
export const GRAVITY_FALL = 4500;
export const GRAVITY_APEX = 1250;
export const JUMP_VELOCITY = 1200;
export const FLAP_VELOCITY = 940;
export const MAX_FALL_SPEED = 1280;
export const COYOTE_SECONDS = 0.1;
export const BUFFER_SECONDS = 0.12;
export const APEX_HANG_SPEED = 300;

// Feathers power the flap (the second jump). Corn refills them.
export const FEATHER_MAX = 100;
export const FEATHER_FLAP_COST = 34;
export const FEATHER_REGEN = 6;
export const FEATHER_PER_CORN = 22;

export const START_HEARTS = 3;
export const INVULNERABLE_SECONDS = 1.4;

// The turkey's fixed screen position; the world scrolls past it.
export const TURKEY_X = 336;
export const TURKEY_W = 76;
export const TURKEY_H = 62;

// Farmer pressure: GAP is how many pixels the farmer runs behind the turkey.
export const GAP_START = 250;
export const GAP_MAX = 430;
export const GAP_GRAB = 44;
export const GAP_DRIFT_CLEAN = 9; // gap gained per second of clean running
export const GAP_PER_DODGE = 14;
export const GAP_PER_CORN = 6;
export const GAP_PER_STUMBLE = 95;
export const GAP_MUD_DRAIN = 26; // gap lost per second stuck in mud

// Scores.
export const SCORE_PER_METRE = 2;
export const SCORE_CORN = 50;
export const SCORE_DODGE = 25;
export const SCORE_CRANBERRY = 150;
export const SCORE_ESCAPE_BONUS = 500;

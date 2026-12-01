#version 300 es
precision highp float;

in vec2 v_uv;
in vec2 v_screenUv;
uniform vec2 u_resolution;
uniform float u_time;
uniform sampler2D u_image;
uniform vec3 u_accent; // injected from `color` (0..1)
uniform float u_linePx; // injected from a number
uniform float u_keepColor; // injected from a number/toggle: 0 = palette, 1 = keep image colors

out vec4 outColor;

// ---- palette (same as the moon/stars) -----------------------------------
const vec3 COL_PAPER = vec3(0.05, 0.05, 0.05);
const vec3 COL_INK = vec3(0.92, 0.91, 0.87);

// ---- tweakables ---------------------------------------------------------
const float WOBBLE = 0.55; // how much lines wander (in stripe widths)
const float PRESSURE = 0.35; // random thickness variation, like pen pressure
const float BOIL_FPS = 6.0; // how often the hand-drawn jitter re-rolls (0 = static)
const float CONTRAST = 1.35; // image contrast before hatching
const float EDGE_STR = 0.10; // outline threshold (lower = more outlines)
const float EDGE_RADIUS = 1.5; // outline tap distance in image texels
const float INVERT = 0.0; // 1.0 = dark lines on light paper (swap the colors too)
const float COLOR_BOOST = 1.25; // saturation/brightness lift for kept image colors
// ------------------------------------------------------------------------

float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}

float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
        mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
}

float luma(vec2 uv) {
    vec3 c = texture(u_image, uv).rgb;
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    l = clamp((l - 0.5) * CONTRAST + 0.5, 0.0, 1.0);
    return mix(l, 1.0 - l, INVERT);
}

// One set of parallel hand-drawn stripes. Returns 1 where there is ink.
float hatch(vec2 pix, float angle, float darkness, float threshold, float seed, float boil) {
    vec2 dir = vec2(cos(angle), sin(angle));

    // low-frequency wander so lines are not perfectly straight
    float wander = (vnoise(pix * 0.025 + seed * 17.3 + boil) - 0.5) * 2.0 * WOBBLE;
    float coord = dot(pix, dir) / u_linePx + wander;

    // distance from the stripe centre: 0 at the middle, 1 at the gap
    float tri = abs(fract(coord) - 0.5) * 2.0;

    // darker area -> fatter stripe; fades in smoothly after the threshold
    float width = clamp((darkness - threshold) * 2.6, 0.0, 1.0);
    // pen pressure: width varies along the line
    width *= 1.0 - PRESSURE + PRESSURE * 2.0 * vnoise(pix * 0.07 + seed * 5.1 + boil);

    return step(tri, width);
}

void main() {
    // v_uv is y-up, images are y-down
    vec2 uv = vec2(v_uv.x, 1.0 - v_uv.y);
    vec2 pix = v_screenUv * u_resolution;

    float lum = luma(uv);
    float darkness = 1.0 - lum;

    // boiling: re-roll the wobble a few times per second
    float boil = BOIL_FPS > 0.0 ? floor(u_time * BOIL_FPS) * 3.7 : 0.0;

    // cross-hatch layers, each kicks in at a darker level
    float h1 = hatch(pix, 0.785, darkness, 0.12, 1.0, boil); // 45 deg, light tones
    float h2 = hatch(pix, 2.356, darkness, 0.35, 2.0, boil); // 135 deg
    float h3 = hatch(pix, 0.12, darkness, 0.58, 3.0, boil); // near-horizontal
    float h4 = hatch(pix, 1.45, darkness, 0.78, 4.0, boil); // near-vertical, darkest

    // outlines from brightness gradient
    vec2 px = EDGE_RADIUS / vec2(textureSize(u_image, 0));
    float gx = luma(uv + vec2(px.x, 0.0)) - luma(uv - vec2(px.x, 0.0));
    float gy = luma(uv + vec2(0.0, px.y)) - luma(uv - vec2(0.0, px.y));
    float edge = step(EDGE_STR, length(vec2(gx, gy)));

    float ink = max(max(h1, h2), max(h3, max(h4, edge)));

    // ---- palette mode (original behavior) ----
    vec3 paletteCol = COL_PAPER;
    if (ink > 0.5) paletteCol = COL_INK;
    // accent: the first (lightest) layer picks up yellow in bright areas
    if (h1 > 0.5 && h2 < 0.5 && darkness < 0.3) paletteCol = u_accent;

    // ---- keep-image-color mode ----
    // Ink takes the source image's color (slightly boosted so it reads on dark paper).
    vec3 imgCol = texture(u_image, uv).rgb;
    float imgLum = dot(imgCol, vec3(0.299, 0.587, 0.114));
    imgCol = clamp(mix(vec3(imgLum), imgCol, COLOR_BOOST) * COLOR_BOOST, 0.0, 1.0);
    vec3 keptCol = ink > 0.5 ? imgCol : COL_PAPER;

    vec3 col = mix(paletteCol, keptCol, step(0.5, u_keepColor));

    outColor = vec4(col, 1.0);
}

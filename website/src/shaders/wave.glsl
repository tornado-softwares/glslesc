#version 300 es
precision highp float;

in vec2 v_uv;
in vec2 v_screenUv;
uniform sampler2D u_backdrop;
uniform vec2 u_resolution;
uniform float u_time;

out vec4 outColor;

// ---- config (set from shader.ts) --------------------------------------
uniform vec3 u_base; // dim dot colour            e.g. vec3(0.28)
uniform vec3 u_shine; // shine colour              e.g. vec3(1.0)

uniform float u_pixelSize; // canvas pixels per dot-pixel        e.g. 1.0 (x devicePixelRatio)
uniform float u_cell; // grid pitch in dot-pixels           e.g. 17.0
uniform float u_dot; // dot size in dot-pixels (< u_cell)  e.g. 9.0

uniform float u_waveMin; // wave height at far left   (0..1)   e.g. 0.04
uniform float u_waveMax; // wave height at far right  (0..1)   e.g. 0.80
uniform float u_waveRough; // jaggedness of the skyline          e.g. 0.12
uniform float u_waveSpeed; // slow drift of the skyline          e.g. 0.03

uniform float u_shineChance; // share of columns that can shine (0..1)  e.g. 0.35
uniform float u_shineSpeed; // sweep speed (screens / sec)             e.g. 0.55
uniform float u_shineTrail; // tail length (0..1 of height)            e.g. 0.35
uniform float u_flipY; // 1.0 if v_screenUv.y = 0 is the bottom, else 0.0
// ------------------------------------------------------------------------

float random(vec2 st) {
    return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
}

float random1(float x) {
    return random(vec2(x, x * 1.37 + 4.1));
}

// smooth 1D value noise
float noise1(float x) {
    float i = floor(x);
    float f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(random1(i), random1(i + 1.0), f);
}

void main() {
    // ---- dot grid -------------------------------------------------------
    vec2 pixelCoord = floor(v_screenUv * (u_resolution / u_pixelSize));
    vec2 cell = floor(pixelCoord / u_cell);
    vec2 local = mod(pixelCoord, u_cell);

    // square dot with a gap around it
    bool inDot = local.x < u_dot && local.y < u_dot;

    // cell centre in 0..1 screen space
    vec2 cellCount = (u_resolution / u_pixelSize) / u_cell;
    vec2 cuv = (cell + 0.5) / cellCount;
    float yBottom = u_flipY > 0.5 ? cuv.y : 1.0 - cuv.y; // 0 = bottom, 1 = top
    float yTop = 1.0 - yBottom; // 0 = top,    1 = bottom

    // ---- wave silhouette ------------------------------------------------
    // rising ramp left -> right, plus layered noise for the jagged hills
    float ramp = smoothstep(0.15, 1.0, cuv.x);
    float h = mix(u_waveMin, u_waveMax, ramp);
    float t = u_time * u_waveSpeed;
    h += (noise1(cell.x * 0.18 + t) - 0.5) * u_waveRough * 2.0 * ramp;
    h += (noise1(cell.x * 0.55 - t * 1.7) - 0.5) * u_waveRough * 0.6;
    h = max(h, 0.0);

    // dots exist below the wave; the very edge is ragged
    float edge = h - yBottom; // > 0 means inside the wave
    float ragged = random(cell + 7.0);
    bool exists = edge > 0.0 && (edge > 0.04 || ragged > 0.55 - edge * 8.0);

    float on = 0.0;
    vec3 col = u_base;

    if (exists && inDot) {
        // static per-dot brightness variation
        float baseLevel = 0.35 + random(cell + 11.0) * 0.65;
        float level = baseLevel;

        // slow random twinkle on individual dots
        float tw = sin(u_time * (0.8 + random(cell + 3.0) * 1.8) + random(cell + 4.0) * 6.28);
        if (random(cell + 5.0) > 0.93 && tw > 0.5) level = 1.0;

        // ---- shine lines: a bright head sweeps top -> bottom down a column
        float colId = cell.x;
        float isActive = step(1.0 - u_shineChance, random1(colId + 21.0));
        float speed = u_shineSpeed * (0.6 + random1(colId + 31.0) * 0.9);
        float period = 1.6 + random1(colId + 41.0) * 3.0; // pause between sweeps
        float phase = random1(colId + 51.0) * period;
        float head = fract((u_time * speed + phase) / period) * period; // 0..period
        // head position in 0..1 of screen height (starts above the top)
        float headY = head * 1.0 - 0.1;

        float d = yTop - headY; // < 0 means the head already passed
        float tail = 0.0;
        if (d <= 0.0 && d > -u_shineTrail) {
            tail = 1.0 - (-d / u_shineTrail);
            tail = tail * tail; // fast falloff
        }
        float shineAmt = isActive * tail;

        // snap to a few brightness steps for a pixel-y look
        shineAmt = floor(shineAmt * 4.0 + 0.5) / 4.0;

        level = max(level * 0.55, 0.0);
        col = mix(u_base * level, u_shine, shineAmt);
        on = 1.0;
    }

    if (on > 0.5) {
        outColor = vec4(col, 1.0);
    } else {
        outColor = texture(u_backdrop, v_screenUv); // keep the scene background
    }
}

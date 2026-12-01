#version 300 es
precision highp float;

in vec2 v_uv;
in vec2 v_screenUv;
uniform vec2 u_resolution;
uniform float u_time;

out vec4 outColor;

// ---- config ------------------------------------------------------------
uniform vec3 u_ink; // dark colour                 e.g. near-black
uniform vec3 u_paper; // light colour                e.g. off-white
uniform float u_pixelSize; // canvas px per dither px     e.g. 2.0
uniform float u_scale; // field zoom                  e.g. 2.2
uniform float u_speed; // field drift speed           e.g. 0.2
uniform float u_grain; // 0 = ordered Bayer, 1 = pure noise
uniform float u_seed;
// ------------------------------------------------------------------------

float bayer2(vec2 a) {
    a = floor(a);
    return fract(a.x / 2.0 + a.y * a.y * 0.75);
}

float bayer8(vec2 a) {
    return (bayer2(0.25 * a) * 0.25 + bayer2(0.5 * a)) * 0.25 + bayer2(a);
}

uint pcg(uint v) {
    uint state = v * 747796405u + 2891336453u;
    uint word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
    return (word >> 22u) ^ word;
}

float hashCell(vec2 cell, float seed) {
    uvec2 ic = uvec2(max(cell, vec2(0.0)));
    uint h = pcg(ic.x ^ (ic.y * 19349663u) ^ uint(seed * 911.0));
    return float(h) * (1.0 / 4294967296.0);
}

// flowing value-noise field, dithered between ink and paper
float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hashCell(i, u_seed);
    float b = hashCell(i + vec2(1.0, 0.0), u_seed);
    float c = hashCell(i + vec2(0.0, 1.0), u_seed);
    float d = hashCell(i + vec2(1.0, 1.0), u_seed);
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

void main() {
    vec2 px = v_screenUv * u_resolution / max(u_pixelSize, 1.0);
    float t = u_time * u_speed;
    vec2 p = v_screenUv * u_scale + vec2(t * 0.35, -t * 0.22);

    // two octaves of drifting value noise = cloudy tone field
    float tone = vnoise(p) * 0.65 + vnoise(p * 2.3 + 17.0) * 0.35;
    tone = clamp((tone - 0.5) * 1.35 + 0.5, 0.0, 1.0);

    float noise = hashCell(mod(px, 512.0), u_seed + 17.0);
    float th = mix(bayer8(mod(px, 8.0)) + 1.0 / 128.0, noise, clamp(u_grain, 0.0, 1.0));

    outColor = vec4(tone > th ? u_ink : u_paper, 1.0);
}

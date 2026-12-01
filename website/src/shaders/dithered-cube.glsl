#version 300 es
precision highp float;

in vec3 v_normal;
in vec2 v_uv;

uniform float u_ditherPx; // canvas pixels per dither cell
uniform float u_randomness; // 0 = ordered pattern, 1 = pure random dots
uniform float u_contrast; // higher = punchier black/white split
uniform float u_seed; // shifts the dither phase per instance
uniform float u_midTint; // 0 = strict black/white, > 0 = dither through u_mid
uniform vec3 u_shadow;
uniform vec3 u_mid;
uniform vec3 u_light;
uniform vec3 u_edge;

out vec4 outColor;

// Compact recursive Bayer 8x8 matrix, values 0 .. 63/64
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

// Integer hash: exact for any cell coordinate, no float-precision stripes
float hashCell(vec2 cell, float seed) {
    uvec2 ic = uvec2(max(cell, vec2(0.0)));
    uint h = pcg(ic.x ^ (ic.y * 19349663u) ^ uint(seed * 911.0));
    return float(h) * (1.0 / 4294967296.0);
}

void main() {
    vec3 n = normalize(v_normal);
    vec3 keyLight = normalize(vec3(-0.35, 0.8, 1.0));
    vec3 fillLight = normalize(vec3(1.0, 0.15, 0.25));

    float base = 0.16
            + max(dot(n, keyLight), 0.0) * 0.84
            + max(dot(n, fillLight), 0.0) * 0.18;

    // Direction toward the light on screen (up-left), expressed in face UV space
    vec2 L = normalize(vec2(-0.35, 0.8));
    vec2 uvDir = dFdx(v_uv) * L.x + dFdy(v_uv) * L.y;
    uvDir = uvDir / max(length(uvDir), 1e-6);

    // Light falls off across the face: bright toward the light, dark away
    float grad = dot(v_uv - 0.5, uvDir);
    float tone = clamp((base + grad * 0.55 - 0.5) * u_contrast + 0.5, 0.0, 1.0);

    // Dither cells sized in canvas pixels but anchored to face UV
    vec2 pxPerUv = 1.0 / max(fwidth(v_uv), vec2(1e-6));
    vec2 cell = v_uv * pxPerUv / max(u_ditherPx, 0.5);

    // Per-face phase so the six sides never repeat the same pattern
    vec3 faceId = floor(n * 7.0) + 8.0;
    float facePhase = hashCell(vec2(faceId.x, faceId.y + faceId.z * 13.0), u_seed);
    cell += floor(vec2(facePhase, hashCell(vec2(facePhase, 7.31), u_seed + 1.0)) * 8.0);

    float noise = hashCell(cell, u_seed + 17.0);
    float threshold = mix(bayer8(mod(cell, 8.0)) + 1.0 / 128.0, noise, clamp(u_randomness, 0.0, 1.0));

    // A touch of tone jitter keeps flat areas from banding
    tone = clamp(tone + (noise - 0.5) * 0.06 * u_randomness, 0.0, 1.0);

    float midOn = step(0.001, u_midTint);
    float idx = floor(tone * (1.0 + midOn) + threshold);

    vec3 color = midOn > 0.5
        ? (idx < 0.5 ? u_shadow : idx < 1.5 ? u_mid : u_light) : (idx < 0.5 ? u_shadow : u_light);

    // Edge lines
    vec2 nearestEdge = min(v_uv, 1.0 - v_uv);
    vec2 pixelWidth = max(fwidth(v_uv), vec2(0.00001));
    vec2 edgePixels = nearestEdge / pixelWidth;
    if (min(edgePixels.x, edgePixels.y) < 1.0) {
        color = u_edge;
    }

    outColor = vec4(color, 1.0);
}

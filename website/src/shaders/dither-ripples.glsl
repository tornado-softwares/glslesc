#version 300 es
precision highp float;

in vec2 v_uv;
in vec2 v_screenUv;
uniform vec2 u_resolution;
uniform float u_time;

out vec4 outColor;

// ---- config ------------------------------------------------------------
uniform vec3 u_ink; // ring colour                 e.g. near-black
uniform vec3 u_paper; // background colour           e.g. off-white
uniform vec3 u_accent; // highlight ring colour       e.g. red
uniform float u_pixelSize; // canvas px per pattern px    e.g. 2.0
uniform float u_rings; // ring count across screen    e.g. 14.0
uniform float u_speed; // ripple speed                e.g. 0.6
uniform float u_twist; // spiral twist amount         e.g. 3.0
// ------------------------------------------------------------------------

// concentric ripple rings, quantized + rotated-grid dithered
void main() {
    vec2 px = v_screenUv * u_resolution / max(u_pixelSize, 1.0);
    float t = u_time * u_speed;

    vec2 centre = vec2(0.5) + 0.08 * vec2(sin(t * 0.7), cos(t * 0.9));
    float d = distance(v_screenUv, centre);
    float angle = atan(v_screenUv.y - centre.y, v_screenUv.x - centre.x);

    // expanding rings with a spiral twist
    float ring = d * u_rings - t + angle * u_twist / 6.2831853;
    float wave = fract(ring);
    float tone = smoothstep(0.0, 0.55, wave) * 0.85 + 0.08;

    // ordered dither on a rotated coarse grid + ring highlight
    const float c = 0.70710678;
    mat2 rot = mat2(c, -c, c, c);
    vec2 g = fract(rot * px / 4.0) - 0.5;
    float dotCov = 1.0 - smoothstep(0.18, 0.34, length(g));

    bool ink = tone > dotCov * 0.85 + 0.05;
    bool highlight = abs(wave - 0.5) < 0.06 && dotCov > 0.4;

    vec3 col = ink ? u_ink : u_paper;
    if (highlight) col = u_accent;
    outColor = vec4(col, 1.0);
}

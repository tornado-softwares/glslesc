#version 300 es
precision highp float;

in vec2 v_screenUv;
uniform sampler2D u_backdrop;
uniform vec2 u_resolution;

uniform vec3 u_cream; // line color
uniform float u_pixelSize; // canvas pixels per grid pixel
uniform float u_gridSize; // cell size in grid pixels
uniform float u_fade; // 0..1 dither strength toward edges

out vec4 outColor;

// 8x8 Bayer ordered dither
float bayer2(vec2 a) {
    a = floor(a);
    return fract(a.x * 0.5 + a.y * a.y * 0.75);
}
float bayer4(vec2 a) {
    return bayer2(0.5 * a) * 0.25 + bayer2(a);
}
float bayer8(vec2 a) {
    return bayer4(0.5 * a) * 0.25 + bayer2(a);
}

void main() {
    vec2 pixelCoord = floor(v_screenUv * (u_resolution / u_pixelSize));
    vec2 local = mod(pixelCoord, u_gridSize);

    // 1.0 in the center, falling toward the edges
    vec2 c = (v_screenUv - 0.5) * vec2(u_resolution.x / u_resolution.y, 1.0);
    float intensity = 1.0 - smoothstep(0.1, 0.8, length(c)) * u_fade;

    bool isLine = local.x < 1.0 || local.y < 1.0;

    if (isLine && intensity > bayer8(pixelCoord)) {
        outColor = vec4(u_cream, 1.0);
    } else {
        outColor = texture(u_backdrop, v_screenUv);
    }
}

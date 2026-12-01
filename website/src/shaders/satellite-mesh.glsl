#version 300 es
precision highp float;

in vec3 v_normal;
uniform float u_ditherPx;
uniform vec3 u_black;
uniform vec3 u_cream;
uniform vec3 u_yellow;

out vec4 outColor;

float bayer2(vec2 a) {
    a = floor(a);
    return fract(a.x * 0.5 + a.y * a.y * 0.75);
}

float bayer4(vec2 a) {
    return bayer2(0.5 * a) * 0.25 + bayer2(a);
}

void main() {
    vec3 normal = normalize(v_normal);
    vec3 lightDir = normalize(vec3(-0.65, 0.75, 1.0));
    float tone = 0.20 + 0.80 * max(dot(normal, lightDir), 0.0);

    vec2 cell = floor(gl_FragCoord.xy / u_ditherPx);
    float shadedTone = tone + (bayer4(cell) - 0.5) * 0.35;

    vec3 color = u_cream;
    if (shadedTone < 0.38) color = u_black;
    else if (shadedTone > 0.82) color = u_yellow;

    outColor = vec4(color, 1.0);
}

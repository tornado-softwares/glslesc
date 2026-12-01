#version 300 es
precision highp float;

in vec2 v_uv;
in vec2 v_screenUv;
uniform sampler2D u_backdrop;
uniform vec2 u_resolution;
uniform float u_time;

out vec4 outColor;

// ---- config (set from shader.ts) --------------------------------------
uniform vec3 u_cream; // cloud highlights
uniform vec3 u_yellow; // warm rim light on sun-facing edges
uniform vec3 u_violet; // cloud shadows

uniform float u_pixelSize; // canvas pixels per dither pixel (e.g. 3.0)
uniform float u_cloudScale; // bigger = smaller clouds      (try 2.2)
uniform float u_cloudSpeed; // drift speed                  (try 0.02)
uniform float u_coverage; // 0..1 how much sky is cloud   (try 0.5)
uniform float u_ditherAmt; // 0..1 how stippled the edges are (try 1.0)
// ------------------------------------------------------------------------

// ---- noise -------------------------------------------------------------
float random(vec2 st) {
    return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
}

float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = random(i);
    float b = random(i + vec2(1.0, 0.0));
    float c = random(i + vec2(0.0, 1.0));
    float d = random(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
    for (int i = 0; i < 5; i++) {
        v += a * vnoise(p);
        p = rot * p * 2.03 + 11.7;
        a *= 0.5;
    }
    return v; // ~0..0.97
}

// domain-warped density -> billowy, cloud-like shapes
float cloud(vec2 p, float t) {
    vec2 q = vec2(fbm(p + vec2(0.0, t * 0.6)),
            fbm(p + vec2(5.2, 1.3) - t * 0.4));
    return fbm(p + 1.6 * q + vec2(t, 0.0));
}

// ---- ordered dithering (8x8 Bayer, no lookup table) --------------------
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
    // pixel grid, same convention as the star shader
    vec2 pixelCoord = floor(v_screenUv * (u_resolution / u_pixelSize));

    // resolution-independent cloud space (sampled at the pixel centre)
    vec2 p = (pixelCoord + 0.5) * u_pixelSize / u_resolution.y;
    p *= u_cloudScale;
    float t = u_time * u_cloudSpeed;

    float d = cloud(p, t);

    // light comes from the upper-left: compare density with a point
    // nudged toward the light. denser behind = we're in shadow.
    vec2 lightDir = normalize(vec2(-0.6, 0.8));
    float dl = cloud(p + lightDir * 0.12, t);
    float light = clamp(0.5 + (d - dl) * 5.0, 0.0, 1.0);

    // ---- coverage: density -> opacity, dithered ------------------------
    float thresh = 1.0 - u_coverage * 0.6 - 0.2; // ~0.4..0.8 range
    float v = clamp((d - thresh) * 4.0, 0.0, 1.0); // hardness of edge
    float b = bayer8(pixelCoord);
    float bd = mix(0.5, b, u_ditherAmt); // 0 = hard edges
    bool isCloud = v > bd && v > 0.001;

    if (!isCloud) {
        outColor = texture(u_backdrop, v_screenUv);
        return;
    }

    // ---- shading: 4 tones, quantised with dithering --------------------
    // thicker cloud core is brighter, shadow side is violet
    float body = smoothstep(0.0, 1.0, v);
    float s = clamp(light * 0.75 + body * 0.35, 0.0, 1.0);

    float levels = 3.0;
    float st = s * levels;
    float tone = (floor(st) + step(bayer8(pixelCoord + 3.0), fract(st))) / levels;

    vec3 shadow = mix(u_violet, u_cream, 0.20);
    vec3 mid = mix(u_violet, u_cream, 0.60);
    vec3 col = shadow;
    col = mix(col, mid, step(0.30, tone));
    col = mix(col, u_cream, step(0.62, tone));

    // sparse warm rim light where the cloud faces the sun
    float rim = step(0.95, tone) * (1.0 - v);
    col = mix(col, u_yellow, rim * step(0.5, bayer8(pixelCoord * 0.5)));

    outColor = vec4(col, 1.0);
}

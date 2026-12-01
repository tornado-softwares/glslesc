#version 300 es
precision highp float;

in vec2 v_uv;
in vec2 v_screenUv;
uniform sampler2D u_backdrop;
uniform vec2 u_resolution;
uniform float u_time;

out vec4 outColor;

// ======================= PARAMS (see shader.ts) ==========================
// global
uniform vec3 u_ink; // dot colour                      0.93 0.93 0.91
uniform float u_pixelSize; // canvas px per dot cell          3.0
uniform float u_ditherAmt; // 0 = flat, 1 = full Bayer        1.0
uniform float u_dotSize; // 0.3..1 fill of each cell        0.70
uniform float u_gamma; // >1 = sparser low densities      1.6
uniform float u_dimGray; // brightness of the faintest dots 0.45
uniform float u_vignette; // 0..1                            0.8
uniform float u_ditherSoft; // soft threshold -> grey dots     0.35
uniform float u_dotSoft; // dot edge softness (round dots)  0.45
uniform float u_bloom; // soft glow under the dots        0.18

// planet
uniform float u_planetR; // radius / screen height          0.54
uniform float u_planetY; // centre Y (0 = bottom)           -0.19
uniform float u_arcFalloff; // how fast arc dies on flanks     2.0
uniform float u_rimWidth; // inner gradient thickness        0.09
uniform float u_rimAmt; // inner gradient density          0.60
uniform float u_lineAmt; // thin bright outer line          0.55
uniform float u_outerHaloAmt; // halo above the limb             0.28
uniform float u_outerHaloFall; // halo decay (bigger = tighter)   14.0

// wash / mist
uniform float u_washAmt; // side lobes density              0.07
uniform float u_glowAmt; // glow hugging the planet         0.10
uniform float u_glowFall; // glow decay outside              5.0
uniform float u_insideAmt; // glow inside the planet          0.25
uniform float u_centerCalm; // 0..1 darkening behind the UI    0.85
uniform float u_mistScale; // noise scale                     1.6
uniform float u_mistSpeed; // drift                           0.02

// ========================================================================

#define FLIP_Y 1
// 1 = premultiplied alpha output (WebGL default canvas). If dots look too dark / fringed, set 0.
#define PREMULTIPLIED 1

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
    return v;
}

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

float dither(float intensity, vec2 pc) {
    float b = mix(0.5, bayer8(pc), u_ditherAmt);
    return step(b * 0.97 + 0.03, intensity);
}

void main() {
    vec2 suv = v_screenUv;
    #if FLIP_Y
    suv.y = 1.0 - suv.y;
    #endif

    vec2 grid = suv * (u_resolution / u_pixelSize);
    vec2 pc = floor(grid);
    vec2 cellUv = fract(grid) - 0.5;

    float asp = u_resolution.x / u_resolution.y;
    vec2 P = (pc + 0.5) * u_pixelSize / u_resolution.y; // y: 0 bottom -> 1 top
    float t = u_time;
    float cx = 0.5 * asp;

    // ---- planet geometry -------------------------------------------------
    vec2 q = P - vec2(cx, u_planetY);
    float r = length(q);
    vec2 n = q / max(r, 1e-4);
    float edge = (vnoise(P * 70.0 + vec2(t * 0.1, 0.0)) - 0.5) * 0.003;
    float d = r - u_planetR + edge; // < 0 inside

    float top = clamp(n.y, 0.0, 1.0);
    float arcW = pow(top, u_arcFalloff);

    float I = 0.0; // strong layers (rim, frame)  -> linear
    float Ilow = 0.0; // faint layers (mist, halos)   -> gamma

    // ---- 1. dotted wash ----------------------------------------------------
    vec2 mp = P * u_mistScale + vec2(t * u_mistSpeed, t * u_mistSpeed * 0.5);
    float md = fbm(mp + 1.2 * vec2(fbm(mp + 3.1), fbm(mp - 7.4)));
    float mod_ = clamp(0.6 + (md - 0.4) * 1.5, 0.3, 1.0);

    vec2 dl = (P - vec2(0.17 * asp, 0.46)) / vec2(0.26 * asp, 0.42);
    vec2 dr = (P - vec2(0.90 * asp, 0.48)) / vec2(0.23 * asp, 0.42);
    float lobes = max(exp(-dot(dl, dl)), 0.95 * exp(-dot(dr, dr)));

    float glow = d > 0.0 ? exp(-d * u_glowFall) : u_insideAmt * exp(d * 6.0);
    float lowFade = smoothstep(0.95, 0.15, P.y);
    float wash = (lobes * u_washAmt + glow * u_glowAmt * (0.3 + 0.7 * lowFade)) * mod_;

    float calm = 1.0 - u_centerCalm * exp(-pow(length((P - vec2(cx, 0.70)) * vec2(0.55, 1.0)), 2.0) * 6.0);
    Ilow = max(Ilow, wash * calm);

    // ---- 2. planet limb -----------------------------------------------------
    float inner = smoothstep(-u_rimWidth * (0.3 + 0.7 * top), 0.0, d);
    float body = pow(inner, 1.7) * (1.0 - smoothstep(0.0, 0.004, d)) * u_rimAmt * (0.06 + 0.94 * pow(top, u_arcFalloff * 0.8));
    float line = smoothstep(-0.007, -0.002, d) * (1.0 - smoothstep(0.0, 0.003, d));
    float lineI = line * u_lineAmt * (0.35 + 0.65 * pow(top, 0.7));
    float outerHalo = d > 0.0 ? exp(-d * u_outerHaloFall) * u_outerHaloAmt * (0.2 + 0.8 * arcW) : 0.0;
    Ilow = max(Ilow, outerHalo);
    I = max(I, max(body, lineI));

    // ---- composite ----------------------------------------------------------------
    float Iall = max(I, pow(clamp(Ilow, 0.0, 1.0), u_gamma));

    // soft ordered dither: pixels just above the threshold are dim, well above are bright
    float bth = mix(0.5, bayer8(pc), u_ditherAmt) * 0.97 + 0.03;
    float lum = smoothstep(0.0, max(u_ditherSoft, 1e-3), Iall - bth);

    // round, soft-edged dot instead of a hard square
    float rr = length(cellUv);
    float rad = 0.5 * u_dotSize;
    float dotMask = 1.0 - smoothstep(rad * (1.0 - u_dotSoft), rad + 0.02, rr);
    float on = lum * dotMask;

    float gray = mix(u_dimGray, 1.0, smoothstep(0.05, 0.7, Iall));
    float haze = pow(clamp(Iall, 0.0, 1.0), 1.6) * u_bloom;

    // transparent output: the dots are the alpha, nothing is painted behind them
    float alpha = clamp(gray * on + haze, 0.0, 1.0);

    vec2 vu = suv - 0.5;
    alpha *= clamp(1.0 - dot(vu, vu) * u_vignette, 0.0, 1.0);

    #if PREMULTIPLIED
    outColor = vec4(u_ink * alpha, alpha); // canvas premultipliedAlpha: true (WebGL default)
    #else
    outColor = vec4(u_ink, alpha); // straight alpha
    #endif
}

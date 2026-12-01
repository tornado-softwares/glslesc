#version 300 es
precision highp float;

in vec2 v_uv;
in vec2 v_screenUv;
uniform vec2 u_resolution;
uniform float u_time; // seconds (e.g. performance.now() / 1000)

out vec4 outColor;

// ---- config ----
uniform float u_pixelSize; // 2
uniform vec3 u_bg; // rgb(20,19,17)
uniform vec3 u_dust; // rgb(30,28,25)
uniform vec3 u_holeCol; // rgb(12,12,10)
uniform vec3 u_peach; // rgb(240,198,160)
uniform vec3 u_cream; // rgb(250,226,200)
uniform vec3 u_dim; // rgb(82,70,60)
uniform vec3 u_star; // rgb(236,232,224)
uniform float u_cx; // 427
uniform float u_cy; // 637
uniform float u_holeR; // 98
uniform float u_dx; // 375
uniform float u_dy; // 634
uniform float u_diskRx; // 258
uniform float u_diskRy; // 30
uniform float u_tilt; // 0.16
uniform float u_crescR; // 137
uniform float u_crescH; // 20
uniform float u_dither; // 0.9
uniform float u_diskWL; // 9
uniform float u_diskWR; // 1.2
uniform float u_diskDim; // 0.3
uniform float u_diskBright; // 0.8
uniform float u_diskGrain; // 0.5
uniform float u_diskFill; // 0.25
uniform float u_diskTaper; // 1.6
uniform float u_ringW; // 1.5
uniform float u_ringFringe; // 3.2
uniform float u_ringFringeDensity; // 0.55
uniform float u_haloReach; // 16
uniform float u_haloSide; // 0.45
uniform float u_haloAmt; // 0.95
// ------------------------------------------------------------------------

// ---- animation speeds (all tweakable from JS) ----
uniform float u_fps; // stepped time, chunky pixel-art motion   12
uniform float u_dustDrift; // background dust drift (px/sec)          2.5
uniform float u_dustMorph; // how fast the dust noise evolves         0.03
uniform float u_starSpeed; // star twinkle speed multiplier           1.0
uniform float u_hazeDrift; // haze drift along the disk (px/sec)      12
uniform float u_crescPulseSpeed; // crescent breathing (rad/sec)            1.6
uniform float u_crescShimmerSpeed; // shimmer travelling across crescent      2.2
uniform float u_diskSpeed; // speckle flow along the disk (px/sec)    45
uniform float u_clumpSpeed; // hot-spot speed, multiplier of diskSpeed 1.0
uniform float u_ringOrbitSpeed; // orbiting cream highlight (rad/sec)      0.9
uniform float u_haloBreathSpeed; // halo breathing (rad/sec)                1.9
uniform float u_haloRippleSpeed; // halo ripple around the ring (rad/sec)   3.0

float hash(vec2 st) {
    return fract(sin(dot(st, vec2(12.9898, 78.233))) * 43758.5453123);
}

float vnoise(vec2 x) {
    vec2 i = floor(x);
    vec2 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float bayer4(vec2 p) {
    int x = int(mod(p.x, 4.0));
    int y = int(mod(p.y, 4.0));
    const float m[16] = float[16](
            0.0, 8.0, 2.0, 10.0,
            12.0, 4.0, 14.0, 6.0,
            3.0, 11.0, 1.0, 9.0,
            15.0, 7.0, 13.0, 5.0);
    return (m[y * 4 + x] + 0.5) / 16.0;
}

void main() {
    // stepped time for a retro, frame-by-frame feel
    float t = floor(u_time * u_fps) / u_fps;

    vec2 lp = floor(v_screenUv * u_resolution / u_pixelSize);
    // work in a virtual 810x880 space so the composition is resolution-independent
    vec2 p = (lp + 0.5) * u_pixelSize * (880.0 / u_resolution.y);

    float bay = mix(0.5, bayer4(lp), u_dither);
    vec2 q = p - vec2(u_cx, u_cy);
    float r = length(q);

    // ---------- background + drifting dust patches ----------
    vec3 col = u_bg;
    vec2 pd = p + vec2(t * u_dustDrift, t * u_dustDrift * 0.4);
    float n = vnoise(pd / 85.0) * 0.65 + vnoise(pd / 37.0 + t * u_dustMorph) * 0.35;
    float dustAmt = smoothstep(0.52, 0.82, n) * 0.35;
    if (bay < dustAmt) col = u_dust;

    // ---------- twinkling stars ----------
    vec2 sc = floor(p / 20.0);
    float srnd = hash(sc);
    if (srnd > 0.81) {
        vec2 off = (vec2(hash(sc + 1.0), hash(sc + 2.0)) - 0.5) * 12.0;
        vec2 sp = mod(p, 20.0) - 10.0 - off;
        float sz = srnd > 0.975 ? 2.0 : 1.0;

        float ph = hash(sc + 9.0) * 6.2831;
        float spd = 0.6 + hash(sc + 11.0) * 2.2;
        float tw = sin(t * spd * u_starSpeed + ph);
        bool visible = tw > -0.88; // brief blink-off
        if (tw > 0.93) sz += 1.0; // occasional flare

        if (visible && abs(sp.x) < sz && abs(sp.y) < sz) {
            col = hash(sc + 5.0) > 0.8 ? u_peach : u_star;
            // dim stars slightly at the low end of their twinkle
            if (tw < -0.6) col = u_dim;
        }
    }

    // ---------- disk frame ----------
    vec2 q2 = p - vec2(u_dx, u_dy);
    float ca = cos(u_tilt);
    float sa = sin(u_tilt);
    vec2 d = vec2(ca * q2.x + sa * q2.y, -sa * q2.x + ca * q2.y);
    float ed = length(d / vec2(u_diskRx, u_diskRy));
    float L = clamp(0.5 - 0.5 * d.x / u_diskRx, 0.0, 1.0);
    float rr = length(d);
    vec2 gr = vec2(d.x / (u_diskRx * u_diskRx), d.y / (u_diskRy * u_diskRy)) / max(ed, 1e-4);
    float sd = (ed - 1.0) / max(length(gr), 1e-5);
    float front = step(0.0, d.y);

    // ---------- haze along disk plane (drifting) ----------
    float plane = exp(-(d.y * d.y) / (38.0 * 38.0)) * exp(-(d.x * d.x) / (430.0 * 430.0));
    plane *= mix(0.55, 0.85, L) * (0.7 + 0.5 * vnoise(vec2(p.x - t * u_hazeDrift, p.y) / 30.0));
    if (bay < plane * 0.6) col = u_dim;

    // ---------- crescent glow over the top (pulsing + shimmer) ----------
    float a = atan(q.x, -q.y);
    float pulse = 1.0 + 0.07 * sin(t * u_crescPulseSpeed) + 0.05 * sin(a * 3.0 - t * u_crescShimmerSpeed);
    float hh = u_crescH * clamp(cos(a * 1.2), 0.0, 1.0) * pulse;
    float dr = r - u_crescR;
    float side = dr > 0.0 ? 1.25 : 0.9;
    float v = hh > 0.5 ? clamp(1.0 - abs(dr) / (hh * side), 0.0, 1.0) : 0.0;
    float halo = clamp(1.0 - abs(r - u_crescR - 8.0) / (hh + 24.0), 0.0, 1.0) * step(0.5, hh);
    if (bay < halo * 0.45) col = u_dim;
    if (bay < v * 1.9) col = u_peach;

    // ---------- disk: flowing speckle + traveling hot spots ----------
    float halfW = mix(u_diskWR, u_diskWL, pow(L, u_diskTaper));
    float prof = clamp(1.0 - abs(sd) / max(halfW, 0.5), 0.0, 1.0);

    // matter orbits: front half flows one way, back half the other
    float dir = front > 0.5 ? -1.0 : 1.0;
    float flow = d.x + dir * t * u_diskSpeed;
    float flowClump = d.x + dir * t * u_diskSpeed * u_clumpSpeed;
    float spark = hash(vec2(floor(flow / u_pixelSize), lp.y) * 1.7 + 3.0);

    float energy = mix(u_diskDim, 1.0, pow(L, u_diskBright));
    // slow bright clumps travelling along the disk
    float clump = 0.5 + 0.5 * sin(flowClump / 22.0 + sin(flowClump / 57.0) * 2.0);
    energy *= mix(0.78, 1.2, clump);

    float I = prof * energy;
    float tt = I * 1.3 + (bay - 0.5) * 0.55 + (spark - 0.5) * u_diskGrain;

    if (ed < 1.0 && front < 0.5 && bay < u_diskFill * L) col = u_dim;

    float tb = tt * 0.9;
    if (prof > 0.0 && front < 0.5) {
        if (tb > 0.6) col = u_peach;
        else if (tb > 0.3) col = u_dim;
    }

    // ---------- hole body ----------
    if (r < u_holeR) col = u_holeCol;

    // ---------- thin ring around the hole ----------
    float topLight = smoothstep(0.4, -0.8, q.y / max(r, 1.0));
    // a cream highlight slowly orbiting the ring
    float orbit = 0.28 * pow(0.5 + 0.5 * cos(a - t * u_ringOrbitSpeed), 6.0);
    float rd = r - (u_holeR + 2.0);

    float reach = u_haloReach * (1.0 + 0.14 * sin(t * u_haloBreathSpeed) + 0.06 * sin(a * 4.0 + t * u_haloRippleSpeed));
    float hs = mix(u_haloSide, 1.0, topLight);
    float haloR = smoothstep(reach, 2.0, rd) * step(2.0, rd) * hs;
    if (bay < haloR * u_haloAmt) col = haloR > 0.5 ? u_peach : u_dim;

    float core = step(abs(rd), u_ringW);
    float fringe = step(abs(rd), u_ringW + u_ringFringe) * (1.0 - core);
    if (core > 0.5) col = (topLight + orbit + (bay - 0.5) * 0.3) > 0.7 ? u_cream : u_peach;
    else if (fringe > 0.5 && bay < u_ringFringeDensity) col = u_peach;

    // ---------- front half of the disk over the hole ----------
    if (prof > 0.0 && front > 0.5) {
        if (tt > 0.6) col = (L > 0.7 && tt > 1.05) ? u_cream : u_peach;
        else if (tt > 0.3) col = u_dim;
    }

    outColor = vec4(col, 1.0);
}

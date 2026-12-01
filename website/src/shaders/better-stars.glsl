#version 300 es
precision highp float;

in vec2 v_uv;
in vec2 v_screenUv;

uniform vec2 u_resolution;
uniform float u_time;

out vec4 outColor;

// Configuration
uniform float u_pixelSize;
uniform float u_dither;

// Palette
uniform vec3 u_dust;
uniform vec3 u_peach;
uniform vec3 u_dim;
uniform vec3 u_star;

// Animation
uniform float u_fps;
uniform float u_dustDrift;
uniform float u_dustMorph;
uniform float u_starSpeed;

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

    return mix(
        mix(a, b, f.x),
        mix(c, d, f.x),
        f.y
    );
}

float bayer4(vec2 p) {
    int x = int(mod(p.x, 4.0));
    int y = int(mod(p.y, 4.0));

    const float m[16] = float[16](
            0.0, 8.0, 2.0, 10.0,
            12.0, 4.0, 14.0, 6.0,
            3.0, 11.0, 1.0, 9.0,
            15.0, 7.0, 13.0, 5.0
        );

    return (m[y * 4 + x] + 0.5) / 16.0;
}

void main() {
    float t = floor(u_time * u_fps) / u_fps;

    vec2 lp = floor(v_screenUv * u_resolution / u_pixelSize);
    vec2 p = (lp + 0.5) * u_pixelSize;

    float bay = mix(0.5, bayer4(lp), u_dither);

    // Transparent background with drifting dust
    vec3 col = vec3(0.0);
    float alpha = 0.0;

    vec2 pd = p + vec2(
                t * u_dustDrift,
                t * u_dustDrift * 0.4
            );

    float n =
        vnoise(pd / 85.0) * 0.65 +
            vnoise(pd / 37.0 + t * u_dustMorph) * 0.35;

    float dustAmt = smoothstep(0.52, 0.82, n) * 0.35;

    if (bay < dustAmt) {
        col = u_dust;
        alpha = 1.0;
    }

    // Twinkling stars
    vec2 sc = floor(p / 20.0);
    float srnd = hash(sc);

    if (srnd > 0.81) {
        vec2 off =
            (vec2(hash(sc + 1.0), hash(sc + 2.0)) - 0.5) * 12.0;

        vec2 sp = mod(p, 20.0) - 10.0 - off;

        float sz = srnd > 0.975 ? 2.0 : 1.0;

        float ph = hash(sc + 9.0) * 6.2831;
        float spd = 0.6 + hash(sc + 11.0) * 2.2;

        float tw = sin(t * spd * u_starSpeed + ph);

        bool visible = tw > -0.88;

        if (tw > 0.93) sz += 1.0;

        if (visible && abs(sp.x) < sz && abs(sp.y) < sz) {
            col = hash(sc + 5.0) > 0.8 ? u_peach : u_star;

            if (tw < -0.6) col = u_dim;

            alpha = 1.0;
        }
    }

    outColor = vec4(col, alpha);
}

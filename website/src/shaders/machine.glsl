#version 300 es
precision highp float;

/**
 * Dithered isometric "machine" — the Fumadocs-style hero illustration.
 *
 * Everything is line work + ordered dither, drawn on the pixel grid, so it
 * matches the rest of the shader set (moon / wave / pipes).
 *
 * Geometry is a cabinet projection: each slab is a front rectangle extruded
 * up-right by DEPTH. Faces are resolved in painter order — front, then right,
 * then top — so a slab above always occludes the top face of the one below.
 *
 * Coordinates are canvas pixels with y pointing down, which is exactly what
 * `v_screenUv * u_resolution` gives (the quad pipeline never flips Y).
 */

in vec2 v_uv;
in vec2 v_screenUv;

uniform sampler2D u_backdrop;
uniform vec2 u_resolution;

uniform float u_pixel; // pixel snap (1 = crisp)
uniform vec3 u_paper; // front faces
uniform vec3 u_paperDim; // receding faces
uniform vec3 u_ink; // line work
uniform vec3 u_accent; // orange pads
uniform vec3 u_hazard; // safety yellow

out vec4 outColor;

const vec2 DEPTH = vec2(54.0, -40.0);

// ---- geometry ----------------------------------------------------------

// (x0, y0, x1, y1) of the four front faces, bottom slab last.
vec4 slabRect(int i) {
    if (i == 0) return vec4(120.0, 90.0, 520.0, 220.0);
    if (i == 1) return vec4(100.0, 234.0, 500.0, 320.0);
    if (i == 2) return vec4(110.0, 334.0, 520.0, 406.0);
    return vec4(100.0, 420.0, 490.0, 516.0);
}

bool inRect(vec2 p, vec4 r) {
    return p.x >= r.x && p.x <= r.z && p.y >= r.y && p.y <= r.w;
}

/** Solve `p = o + st.x*u + st.y*v`; true when st lands inside the unit square. */
bool inPar(vec2 p, vec2 o, vec2 u, vec2 v, out vec2 st) {
    float det = u.x * v.y - u.y * v.x;
    if (abs(det) < 1e-6) {
        st = vec2(0.0);
        return false;
    }
    vec2 q = p - o;
    st = vec2((q.x * v.y - q.y * v.x) / det, (u.x * q.y - u.y * q.x) / det);
    return st.x >= 0.0 && st.x <= 1.0 && st.y >= 0.0 && st.y <= 1.0;
}

float edgeDist(vec2 p, vec4 r) {
    return min(min(p.x - r.x, r.z - p.x), min(p.y - r.y, r.w - p.y));
}

/** A sub-rectangle of `r` given in fractional (0..1) face coordinates. */
bool fracRect(vec2 p, vec4 r, float x0, float y0, float x1, float y1) {
    float W = r.z - r.x;
    float H = r.w - r.y;
    return p.x >= r.x + x0 * W && p.x <= r.x + x1 * W &&
        p.y >= r.y + y0 * H && p.y <= r.y + y1 * H;
}

// ---- dingbats ----------------------------------------------------------

float bayer2(vec2 a) {
    a = floor(a);
    return fract(a.x * 0.5 + a.y * a.y * 0.75);
}

float bayer4(vec2 a) {
    return bayer2(0.5 * a) * 0.25 + bayer2(a);
}

// ---- faces -------------------------------------------------------------

vec3 frontFace(vec2 p, vec4 r, int i) {
    vec3 col = u_paper;
    float W = r.z - r.x;

    // Outer ink border keeps the silhouette crisp against the dark page.
    if (edgeDist(p, r) < 2.0) col = u_ink;

    if (i == 0) {
        // Big install panel: three columns.
        if (abs(p.x - (r.x + W * 0.34)) < 1.0) col = u_ink;
        if (abs(p.x - (r.x + W * 0.68)) < 1.0) col = u_ink;

        // left column (orange label + text bars)
        if (fracRect(p, r, 0.05, 0.10, 0.18, 0.17)) col = u_accent;
        if (fracRect(p, r, 0.05, 0.24, 0.14, 0.275)) col = u_ink;
        if (fracRect(p, r, 0.05, 0.33, 0.15, 0.365)) col = u_ink;
        if (fracRect(p, r, 0.05, 0.42, 0.12, 0.455)) col = u_ink;

        // middle column
        if (fracRect(p, r, 0.40, 0.11, 0.62, 0.15)) col = u_ink;
        if (fracRect(p, r, 0.40, 0.21, 0.63, 0.235)) col = u_ink;
        if (fracRect(p, r, 0.40, 0.28, 0.60, 0.305)) col = u_ink;
        if (fracRect(p, r, 0.40, 0.35, 0.63, 0.375)) col = u_ink;

        // right column
        if (fracRect(p, r, 0.72, 0.11, 0.88, 0.145)) col = u_ink;
        if (fracRect(p, r, 0.72, 0.21, 0.90, 0.245)) col = u_ink;
        if (fracRect(p, r, 0.72, 0.31, 0.86, 0.345)) col = u_ink;

        // orange buttons, lower right
        if (fracRect(p, r, 0.72, 0.72, 0.76, 0.82)) col = u_accent;
        if (fracRect(p, r, 0.78, 0.72, 0.82, 0.82)) col = u_accent;
        if (fracRect(p, r, 0.84, 0.72, 0.88, 0.82)) col = u_accent;
    } else if (i == 1) {
        // Two-up row.
        if (abs(p.x - (r.x + W * 0.5)) < 1.0) col = u_ink;

        if (fracRect(p, r, 0.05, 0.18, 0.13, 0.38)) col = u_accent;
        if (fracRect(p, r, 0.17, 0.20, 0.42, 0.27)) col = u_ink;
        if (fracRect(p, r, 0.17, 0.31, 0.36, 0.35)) col = u_ink;

        if (fracRect(p, r, 0.55, 0.18, 0.63, 0.38)) col = u_accent;
        if (fracRect(p, r, 0.67, 0.20, 0.92, 0.27)) col = u_ink;
        if (fracRect(p, r, 0.67, 0.31, 0.86, 0.35)) col = u_ink;
    } else if (i == 2) {
        // Content bar with a meter on the right.
        if (fracRect(p, r, 0.04, 0.22, 0.12, 0.78)) col = u_accent;
        if (fracRect(p, r, 0.17, 0.24, 0.45, 0.33)) col = u_ink;
        if (fracRect(p, r, 0.17, 0.42, 0.60, 0.48)) col = u_ink;
        if (fracRect(p, r, 0.17, 0.56, 0.52, 0.62)) col = u_ink;

        if (fracRect(p, r, 0.72, 0.24, 0.94, 0.40)) col = u_ink;
        if (fracRect(p, r, 0.75, 0.28, 0.91, 0.36)) col = u_paper;
    } else {
        // Bottom bar: icon, label, right box, hazard foot.
        if (fracRect(p, r, 0.04, 0.26, 0.11, 0.74)) col = u_accent;
        if (fracRect(p, r, 0.16, 0.30, 0.40, 0.40)) col = u_ink;
        if (fracRect(p, r, 0.16, 0.52, 0.30, 0.60)) col = u_ink;

        if (fracRect(p, r, 0.62, 0.28, 0.90, 0.46)) col = u_ink;
        if (fracRect(p, r, 0.65, 0.32, 0.87, 0.42)) col = u_paper;

        if (fracRect(p, r, 0.0, 0.84, 1.0, 1.0)) {
            float s = mod(p.x - p.y, 14.0);
            col = s < 7.0 ? u_hazard : u_ink;
        }
    }

    return col;
}

vec3 rightFace(vec2 p, float depth, int i) {
    if (i == 2) {
        // Hazard stripes on the middle slab's side.
        return mod(p.x - p.y, 14.0) < 7.0 ? u_hazard : u_ink;
    }
    // Halftone ramp: sparse at the front edge, dense toward the back.
    vec3 col = u_paperDim;
    float level = 0.12 + 0.55 * depth;
    if (bayer4(floor(p / 3.0)) < level) col = u_ink;
    return col;
}

vec3 topFace(vec2 p) {
    vec3 col = u_paper;
    if (mod(p.x + p.y, 9.0) < 1.5) col = u_ink; // 45° hatch
    return col;
}

// ---- main --------------------------------------------------------------

void main() {
    float px = max(1.0, u_pixel);
    // Snap to the pixel grid so every line is chunky and stable.
    vec2 p = (floor(v_screenUv * u_resolution / px) + 0.5) * px;

    vec3 col = vec3(0.0);
    bool hit = false;

    // 1. Front faces: closest to the camera, so they win every overlap.
    for (int i = 0; i < 4; i++) {
        if (hit) break;
        vec4 r = slabRect(i);
        if (inRect(p, r)) {
            col = frontFace(p, r, i);
            hit = true;
        }
    }

    // 2. Right faces (extruded toward +DEPTH).
    for (int i = 0; i < 4; i++) {
        if (hit) break;
        vec4 r = slabRect(i);
        vec2 st;
        if (inPar(p, vec2(r.z, r.y), DEPTH, vec2(0.0, r.w - r.y), st)) {
            col = rightFace(p, st.x, i);
            hit = true;
        }
    }

    // 3. Top faces.
    for (int i = 0; i < 4; i++) {
        if (hit) break;
        vec4 r = slabRect(i);
        vec2 st;
        if (inPar(p, vec2(r.x, r.y), vec2(r.z - r.x, 0.0), DEPTH, st)) {
            col = topFace(p);
            hit = true;
        }
    }

    outColor = hit ? vec4(col, 1.0) : texture(u_backdrop, v_screenUv);
}

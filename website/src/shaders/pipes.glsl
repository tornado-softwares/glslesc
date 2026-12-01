#version 300 es
precision highp float;

in vec2 v_uv;
in vec2 v_screenUv;

uniform sampler2D u_backdrop;
uniform vec2 u_resolution;
uniform float u_time;

// Points are linked in pairs: (0,1), (2,3), (4,5), (6,7).
// Even index = output port, odd index = input port.
uniform vec2 u_points[8];
// Exit direction of the output port: 0 = horizontal, 1 = vertical.
uniform float u_axis[8];
uniform int u_count;

uniform float u_pixel;
uniform float u_radius;
uniform float u_speed;
uniform float u_trail;
uniform int u_packets;

uniform vec3 u_body;
uniform float u_bodyAlpha;
uniform vec3 u_edge;
uniform vec3 u_packet;
uniform vec3 u_core;

out vec4 outColor;

const int MAX_POINTS = 8;
const int MAX_PACKETS = 4;

vec2 safeDir(vec2 d) {
    return length(d) > 0.0001 ? normalize(d) : vec2(1.0, 0.0);
}

void considerSegment(
    vec2 p, vec2 a, vec2 b, float baseArc,
    inout float bestDistance, inout float bestArc
) {
    vec2 ab = b - a;
    float len2 = dot(ab, ab);
    if (len2 < 0.0001) {
        float d0 = length(p - a);
        if (d0 < bestDistance) {
            bestDistance = d0;
            bestArc = baseArc;
        }
        return;
    }
    float t = clamp(dot(p - a, ab) / len2, 0.0, 1.0);
    float d = length(p - (a + ab * t));
    if (d < bestDistance) {
        bestDistance = d;
        bestArc = baseArc + t * sqrt(len2);
    }
}

void pointAtPoly(vec2 P[6], float s, out vec2 pt, out vec2 dir) {
    pt = P[0];
    dir = vec2(1.0, 0.0);
    for (int j = 0; j < 5; j++) {
        vec2 d = P[j + 1] - P[j];
        float l = length(d);
        if (l < 0.0001) continue;
        dir = d / l;
        pt = P[j] + dir * min(s, l);
        if (s <= l) return;
        s -= l;
    }
}

bool rect(vec2 p, vec2 c, vec2 hs, float pixel, inout vec3 col, vec3 edge, vec3 fill) {
    vec2 q = abs(p - c);
    if (q.x > hs.x || q.y > hs.y) return false;
    bool ring = q.x > hs.x - pixel || q.y > hs.y - pixel;
    col = ring ? edge : fill;
    return true;
}

bool solid(vec2 p, vec2 c, vec2 hs, inout vec3 col, vec3 fill) {
    vec2 q = abs(p - c);
    if (q.x > hs.x || q.y > hs.y) return false;
    col = fill;
    return true;
}

void main() {
    float pixel = max(1.0, u_pixel);
    vec2 cell = floor(v_screenUv * u_resolution / pixel);
    vec2 p = (cell + 0.5) * pixel;

    vec4 background = texture(u_backdrop, v_screenUv);

    float bestDistance = 1e9;
    float bestArc = 0.0;
    float acc = 0.0;

    vec3 markCol = vec3(0.0);
    bool marked = false;
    vec3 pipCol = vec3(0.0);
    bool pipHit = false;

    float nodeHalf = u_radius * 3.0;
    float chamferSize = u_radius * 3.0;

    for (int i = 0; i < MAX_POINTS - 1; i++) {
        if (i + 1 >= u_count) break;
        // only link (0,1), (2,3), (4,5)...: skip odd starts
        if (i - (i / 2) * 2 == 1) continue;

        bool vertical = u_axis[i] > 0.5;

        vec2 a = u_points[i];
        vec2 b = u_points[i + 1];

        vec2 c1, c2;
        if (vertical) {
            float midY = floor((a.y + b.y) * 0.5 / pixel + 0.5) * pixel;
            c1 = vec2(a.x, midY);
            c2 = vec2(b.x, midY);
        } else {
            float midX = floor((a.x + b.x) * 0.5 / pixel + 0.5) * pixel;
            c1 = vec2(midX, a.y);
            c2 = vec2(midX, b.y);
        }

        float l1 = length(c1 - a);
        float l2 = length(c2 - c1);
        float l3 = length(b - c2);

        vec2 d1 = safeDir(c1 - a);
        vec2 dm = safeDir(c2 - c1);
        vec2 d3 = safeDir(b - c2);

        float ch = min(chamferSize, min(min(l1, l3), l2 * 0.5));

        vec2 P[6];
        P[0] = a;
        P[1] = c1 - d1 * ch;
        P[2] = c1 + dm * ch;
        P[3] = c2 - dm * ch;
        P[4] = c2 + d3 * ch;
        P[5] = b;

        float len = 0.0;
        for (int j = 0; j < 5; j++) {
            float sl = length(P[j + 1] - P[j]);
            considerSegment(p, P[j], P[j + 1], acc + len, bestDistance, bestArc);
            len += sl;
        }
        acc += len;

        vec2 pt, dir;

        pointAtPoly(P, len * 0.62, pt, dir);
        pt = (floor(pt / pixel) + 0.5) * pixel;
        float along = pixel * 3.0;
        float across = u_radius * 3.0;
        vec2 hs = abs(dir.x) > 0.5 ? vec2(along, across) : vec2(across, along);
        if (rect(p, pt, hs, pixel, markCol, u_edge, u_body)) marked = true;

        vec2 sa = (floor((a + d1 * (nodeHalf + pixel * 2.0)) / pixel) + 0.5) * pixel;
        vec2 sb = (floor((b - d3 * (nodeHalf + pixel * 2.0)) / pixel) + 0.5) * pixel;
        vec2 hsa = abs(d1.x) > 0.5 ? vec2(pixel * 2.0, u_radius + pixel) : vec2(u_radius + pixel, pixel * 2.0);
        vec2 hsb = abs(d3.x) > 0.5 ? vec2(pixel * 2.0, u_radius + pixel) : vec2(u_radius + pixel, pixel * 2.0);
        if (solid(p, sa, hsa, pipCol, u_edge * 0.75)) pipHit = true;
        if (solid(p, sb, hsb, pipCol, u_edge * 0.75)) pipHit = true;
    }

    for (int i = 0; i < MAX_POINTS; i++) {
        if (i >= u_count) break;
        vec2 c = (floor(u_points[i] / pixel) + 0.5) * pixel;
        if (rect(p, c, vec2(nodeHalf), pixel, markCol, u_edge, u_body)) marked = true;
    }

    float total = acc;
    float inner = max(0.0, u_radius - pixel);

    vec3 col = background.rgb;
    float alpha = background.a;
    bool lit = false;

    if (bestDistance <= u_radius) {
        if (bestDistance > inner) {
            col = u_edge;
            alpha = 1.0;
        } else {
            col = u_body;
            alpha = u_bodyAlpha;
        }
        lit = true;
    }

    if (total > 0.0 && u_packets > 0 && u_trail > 0.0 && bestDistance <= inner) {
        float headOffset = mod(u_time * u_speed, total);
        float spacing = total / float(u_packets);

        for (int k = 0; k < MAX_PACKETS; k++) {
            if (k >= u_packets) break;
            float head = mod(headOffset + float(k) * spacing, total);
            // round capsule rolling through the pipe: a disk on the centreline
            float rel = mod(head - bestArc + total * 0.5, total) - total * 0.5;
            float r = inner * 0.9;
            // glass capsule: a disk stretched along the pipe
            float stretch = r * 1.8;
            float d = length(vec2(rel / stretch, bestDistance / r)) * min(stretch, r);
            if (d >= r) continue;

            // glass ball: translucent body, brighter rim, small hot glint
            float rim = smoothstep(r - pixel * 2.0, r, d);
            col = mix(u_body, u_packet, mix(0.55, 1.0, rim));
            alpha = mix(u_bodyAlpha * 0.9, 1.0, rim);
            float glint = length(vec2(rel - r * 0.35, bestDistance));
            if (glint < pixel * 1.5) {
                col = u_core;
                alpha = 1.0;
            }
            lit = true;
        }
    }

    if (pipHit) {
        col = pipCol;
        alpha = 1.0;
        lit = true;
    }

    if (marked) {
        col = markCol;
        alpha = all(equal(markCol, u_edge)) ? 1.0 : u_bodyAlpha;
        lit = true;
    }

    outColor = vec4(col * alpha, alpha);
}

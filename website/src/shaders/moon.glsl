#version 300 es
precision highp float;

in vec2 v_uv;
in vec2 v_screenUv;
in vec3 v_normal;
in vec3 v_worldPosition;
flat in float v_isMesh;

uniform vec2 u_resolution;
uniform float u_time;
uniform sampler2D u_backdrop;
uniform sampler2D u_moonTex; // equirectangular moon map
uniform vec3 u_cameraPosition;

out vec4 outColor;

// ---- config (set from shader.ts) --------------------------------------
uniform float u_ditherPx; // canvas pixels per dither cell (bigger = chunkier)
uniform float u_moonR; // moon radius (1.0 = quad edge, quad pipeline only)
uniform float u_ringPx; // outline thickness in canvas pixels
uniform float u_rotSpeed; // quad texture rotation (mesh rotation is in its model matrix)

// Anti-flicker: which mip level of the moon map to sample.
// Higher = smoother and more stable, but fewer fine craters.
// Rule of thumb: 2.0 for a 2k map, 3.0 for a 4k map. 0.0 = old flickery look.
uniform float u_texLod;
uniform float u_albedoGain; // contrast stretch (lower = less noise amplified)

uniform vec3 u_black;
uniform vec3 u_night;
uniform vec3 u_cream;
uniform vec3 u_yellow;
// ------------------------------------------------------------------------

float bayer2(vec2 a) {
    a = floor(a);
    return fract(a.x * 0.5 + a.y * a.y * 0.75);
}

float bayer4(vec2 a) {
    return bayer2(0.5 * a) * 0.25 + bayer2(a);
}

void main() {
    vec3 n;
    vec2 moonUv;
    vec2 cell;

    if (v_isMesh < 0.5) {
        // ---- quad pipeline: ray-cast a sphere from the rect's UVs
        vec2 pix = v_screenUv * u_resolution;
        vec4 back = texture(u_backdrop, v_screenUv);

        // Silhouette + outline on the real pixel grid (never snapped, so the
        // edge is a clean continuous circle with no gaps).
        vec2 pRaw = (v_uv - 0.5) * 2.0;
        float rRaw = length(pRaw);
        float pxR = fwidth(rRaw);

        if (rRaw > u_moonR) {
            outColor = back;
            return;
        }
        if (rRaw > u_moonR - u_ringPx * pxR) {
            outColor = vec4(u_yellow, 1.0);
            return;
        }

        // Chunky shading: snap to the centre of the dither cell.
        cell = floor(pix / u_ditherPx);
        vec2 ofs = (cell + 0.5) * u_ditherPx - pix;
        vec2 uvSnap = v_uv + dFdx(v_uv) * ofs.x + dFdy(v_uv) * ofs.y;

        vec2 s = (uvSnap - 0.5) * 2.0 / u_moonR;
        float sl = length(s);
        if (sl > 1.0) s /= sl; // keep snapped samples on the sphere near the rim
        n = vec3(s, sqrt(max(0.0, 1.0 - dot(s, s))));

        float a = u_time * u_rotSpeed;
        float ca = cos(a), sa = sin(a);
        vec3 q = vec3(ca * n.x + sa * n.z, n.y, -sa * n.x + ca * n.z);

        moonUv = vec2(
                atan(q.x, q.z) / 6.2831853 + 0.5,
                0.5 - asin(clamp(q.y, -1.0, 1.0)) / 3.1415927
            );
    } else {
        // ---- mesh pipeline: geometry already supplies normals and sphere UVs
        n = normalize(v_normal);
        // Sphere UVs run u = phi / 2pi, while the quad ray-cast uses
        // atan(x, z) / 2pi + 0.5. The +0.5 half-turn makes both pipelines
        // sample the same longitude (S wraps, so it stays seamless).
        moonUv = vec2(v_uv.x + 0.5, v_uv.y);
        cell = floor(gl_FragCoord.xy / u_ditherPx);
    }

    // Explicit LOD: pre-blurred sample, and no atan-seam artifacts.
    float tex = textureLod(u_moonTex, moonUv, u_texLod).r;
    float albedo = clamp((tex - 0.25) * u_albedoGain, 0.0, 1.0);

    float t = u_time * 0.1;
    vec3 lightDir = normalize(vec3(-0.85 + 0.15 * sin(t), 0.30, 0.45));
    float light = smoothstep(-0.30, 0.70, dot(n, lightDir));
    float tone = albedo * light;

    float d1 = bayer4(cell) - 0.5;
    float d2 = bayer4(cell + vec2(2.0, 1.0)) - 0.5;

    vec3 col;
    if (tone + d1 * 0.55 < 0.30) {
        col = (light < 0.12) ? u_night : u_black;
    } else if (tone + d2 * 0.22 > 0.78) {
        col = u_yellow;
    } else {
        col = u_cream;
    }

    if (v_isMesh > 0.5) {
        // The quad pipeline draws its ring from screen-space radius; the mesh
        // gets the same palette accent from a real view-angle rim test.
        vec3 viewDir = normalize(u_cameraPosition - v_worldPosition);
        if (dot(n, viewDir) < 0.09) col = u_yellow;
    }

    outColor = vec4(col, 1.0);
}

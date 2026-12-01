#version 300 es
precision highp float;

in vec2 v_uv;
in vec2 v_screenUv;
uniform sampler2D u_backdrop;
uniform vec2 u_resolution;
uniform float u_time;

out vec4 outColor;

// ---- config (set from shader.ts) --------------------------------------
uniform vec3 u_cream;
uniform vec3 u_yellow;
uniform vec3 u_violet;

uniform float u_pixelSize; // canvas pixels per star pixel
uniform float u_cell; // star grid cell size (in star pixels)
uniform float u_density; // rnd threshold: higher = fewer stars
uniform float u_sparkChance; // rnd threshold for blinking cross sparks
uniform float u_violetChance; // share of sparks that are violet (0 = none)
// ------------------------------------------------------------------------

float random(vec2 st) {
    return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
}

void main() {
    vec2 pixelCoord = floor(v_screenUv * (u_resolution / u_pixelSize));
    vec2 cellSize = vec2(u_cell);
    vec2 cell = floor(pixelCoord / cellSize);
    vec2 cellLocal = mod(pixelCoord, cellSize) - cellSize * 0.5;
    float rnd = random(cell);

    float on = 0.0;
    vec3 starCol = u_cream;

    if (rnd > u_density) {
        float rx = floor((random(cell + 1.0) - 0.5) * (cellSize.x * 0.6));
        float ry = floor((random(cell + 2.0) - 0.5) * (cellSize.y * 0.6));
        vec2 p = cellLocal - vec2(rx, ry);
        float dx = abs(p.x);
        float dy = abs(p.y);

        // single-pixel dot (cream)
        if (dx <= 0.5 && dy <= 0.5) {
            on = 1.0;
            starCol = u_cream;
        }

        // blinking cross spark (yellow, rarely violet)
        if (rnd > u_sparkChance) {
            float speed = 1.35 + random(cell + 3.0) * 2.0;
            float phase = random(cell + 4.0) * 6.28;
            float blink = sin(u_time * speed + phase);
            if (blink > 0.4) {
                if ((dx <= 1.0 && dy <= 0.5) || (dy <= 1.0 && dx <= 0.5)) {
                    on = 1.0;
                    starCol = (random(cell + 5.0) < u_violetChance) ? u_violet : u_yellow;
                }
            }
        }
    }

    if (on > 0.5) {
        outColor = vec4(starCol, 1.0);
    } else {
        outColor = texture(u_backdrop, v_screenUv); // keep the scene background
    }
}

#version 300 es
precision highp float;

in vec3 a_position;
in vec3 a_normal;
in vec2 a_uv;

uniform mat4 u_model;
uniform mat4 u_view;
uniform mat4 u_projection;
uniform mat3 u_normalMatrix;

out vec3 v_normal;
out vec3 v_worldPosition;
out vec2 v_uv;
out vec2 v_screenUv;
flat out float v_isMesh;

void main() {
    vec4 worldPosition = u_model * vec4(a_position, 1.0);
    vec4 clip = u_projection * u_view * worldPosition;

    // Compensate for the engine framebuffer's final vertical blit flip.
    gl_Position = vec4(clip.x, -clip.y, clip.z, clip.w);
    v_normal = normalize(u_normalMatrix * a_normal);
    v_worldPosition = worldPosition.xyz;
    v_uv = a_uv;
    v_screenUv = vec2(0.0);
    v_isMesh = 1.0;
}

"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls, Grid, MeshReflectorMaterial } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import { Bug } from "lucide-react";
import * as THREE from "three";
import { normalizeContributions, type ContributionDay, type ContributionsData } from "@/utils/githubContributions";

interface GitHubActivityFunProps {
    username: string;
}

// Layout constants (world units)
const GAP = 1.05;
const WIDTH = 53;
const DEPTH = 7;
const BAR = 0.85;
const HALF_W = (WIDTH / 2) * GAP;
const HALF_D = (DEPTH / 2) * GAP;
const FOV = 38;
const BACKGROUND = "#03060a";

type RGB = [number, number, number];

// Values above 1 are intentional: they are what the bloom pass picks up.
const TEAL: RGB = [0.03, 0.4, 0.6];
const CYAN: RGB = [0.06, 1.0, 1.35];
const ICE: RGB = [0.4, 1.45, 1.8];
const ORANGE: RGB = [1.9, 0.5, 0.06];

const LEGEND = ["#0b5f80", "#12b9e0", "#7fe9ff", "#ff8a1f"];

// Bug hunt: bugs infect commit days and spread to neighbours until tapped.
const GAME_SECONDS = 40;
const BREACH_LIMIT = 12;
const SPREAD_SECONDS = 6;
const START_BUGS = 2;
const BUG_MIN_HEIGHT = 5;
const BEST_KEY = "git-matrix-bug-hunt-best";

// Each misclick on a clean build raises the quake to the next magnitude; the last one levels the grid.
const QUAKE_STEPS = [3.2, 4.8, 6.1, 7.4, 8.6, 9.5];
const COLLAPSE_SECONDS = 2.2;

type GamePhase = "idle" | "playing" | "won" | "lost" | "collapsed";
type GameResult = "won" | "lost" | "collapsed";

interface GameHud {
    seconds: number;
    score: number;
    bugs: number;
    magnitude: number;
}

interface Cve {
    name: string;
    id: string;
    cvss: number;
    impact: string;
}

// CVSS v3.1 base scores as published by NVD (React2Shell: as scored by its CNA).
const CVES: Cve[] = [
    { name: "Log4Shell", id: "CVE-2021-44228", cvss: 10.0, impact: "Remote code execution in Log4j, buried in countless Java apps" },
    { name: "XZ Utils backdoor", id: "CVE-2024-3094", cvss: 10.0, impact: "Supply-chain backdoor planted in liblzma to reach sshd" },
    { name: "Zerologon", id: "CVE-2020-1472", cvss: 10.0, impact: "Netlogon flaw that hands over the domain controller" },
    { name: "PAN-OS GlobalProtect", id: "CVE-2024-3400", cvss: 10.0, impact: "Unauthenticated root command injection on firewalls" },
    { name: "React2Shell", id: "CVE-2025-55182", cvss: 10.0, impact: "Pre-auth remote code execution in React Server Components" },
    { name: "Shellshock", id: "CVE-2014-6271", cvss: 9.8, impact: "Command injection through Bash environment variables" },
    { name: "BlueKeep", id: "CVE-2019-0708", cvss: 9.8, impact: "Wormable pre-auth remote code execution in Windows RDP" },
    { name: "ProxyLogon", id: "CVE-2021-26855", cvss: 9.8, impact: "Exchange Server takeover, mass-exploited within days" },
    { name: "Spring4Shell", id: "CVE-2022-22965", cvss: 9.8, impact: "Remote code execution through Spring data binding" },
    { name: "MOVEit Transfer SQLi", id: "CVE-2023-34362", cvss: 9.8, impact: "SQL injection behind a mass data-theft campaign" },
    { name: "Apache Struts 2", id: "CVE-2017-5638", cvss: 9.8, impact: "Remote code execution exploited in the Equifax breach" },
    { name: "EternalBlue", id: "CVE-2017-0144", cvss: 8.8, impact: "SMBv1 remote code execution that powered WannaCry" },
    { name: "PrintNightmare", id: "CVE-2021-34527", cvss: 8.8, impact: "Windows Print Spooler code execution as SYSTEM" },
    { name: "regreSSHion", id: "CVE-2024-6387", cvss: 8.1, impact: "OpenSSH signal race giving unauthenticated root" },
    { name: "Heartbleed", id: "CVE-2014-0160", cvss: 7.5, impact: "OpenSSL memory leak exposing keys and passwords" },
];

interface Pop {
    key: number;
    x: number;
    y: number;
    cve?: Cve;
    magnitude?: number;
}

function severity(cvss: number): { label: string; color: string } {
    return cvss >= 9 ? { label: "Critical", color: "#ff4d6d" } : { label: "High", color: "#ff8a1f" };
}

function mix(a: RGB, b: RGB, t: number): RGB {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** Cyan ramp by relative activity; the busiest days switch to orange. */
function barColor(count: number, max: number, hot: number): RGB {
    if (count >= hot) return ORANGE;
    const t = Math.sqrt(count / max);
    return t < 0.5 ? mix(TEAL, CYAN, t * 2) : mix(CYAN, ICE, (t - 0.5) * 2);
}

/** Square-root scale keeps a 40-commit day in frame without flattening quiet days. */
function barHeight(count: number): number {
    return 0.25 + Math.sqrt(count) * 1.1;
}

function dayPosition(day: ContributionDay): [number, number] {
    return [(day.x - WIDTH / 2 + 0.5) * GAP, (day.y - DEPTH / 2 + 0.5) * GAP];
}

const BAR_VERTEX = /* glsl */ `
    uniform float uGrow;
    uniform float uTime;
    uniform float uShake;
    uniform float uCollapse;
    attribute vec3 aColor;
    attribute float aIdx;
    attribute float aBug;
    attribute float aFall;
    varying float vBug;
    varying float vFall;
    varying vec3 vColor;
    varying vec2 vUv;
    varying vec3 vN;
    varying float vY;
    varying float vH;
    varying float vWX;
    varying float vIdx;

    void main() {
        vUv = uv;
        vN = normal;
        vColor = aColor;
        vIdx = aIdx;

        vec4 origin = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float xn = clamp(origin.x / ${(HALF_W * 2).toFixed(2)} + 0.5, 0.0, 1.0);
        float g = clamp(uGrow * 1.8 - xn * 0.8, 0.0, 1.0);
        g = 1.0 - pow(1.0 - g, 4.0);

        // An infected day stands tall so it is easy to spot and to hit.
        float h = length(instanceMatrix[1].xyz);
        float lift = mix(1.0, max(h, ${BUG_MIN_HEIGHT.toFixed(1)}) / h, aBug);

        // A destroyed build drops into the floor; a full collapse takes them all, a few at a time.
        float rnd = fract(sin(aIdx * 12.9898) * 43758.5453);
        float fall = max(aFall, clamp(uCollapse * 1.5 - rnd * 0.5, 0.0, 1.0));
        float stand = 1.0 - fall * fall;

        vec3 p = position;
        p.y *= g * lift * stand;
        // Quakes whip the tops of the buildings; falling ones lean as they go.
        float top = position.y * min(h * lift, 7.0);
        p.x += sin(uTime * 37.0 + aIdx * 2.3) * uShake * top * 0.09 + (rnd - 0.5) * fall * top * 0.5;
        p.z += cos(uTime * 31.0 + aIdx * 1.7) * uShake * top * 0.07;
        vY = position.y;
        vH = h * g * lift * stand;
        vBug = aBug;
        vFall = fall;

        vec4 world = modelMatrix * instanceMatrix * vec4(p, 1.0);
        vWX = world.x;
        gl_Position = projectionMatrix * viewMatrix * world;
    }
`;

const BAR_FRAGMENT = /* glsl */ `
    uniform float uTime;
    uniform float uSweep;
    uniform float uHover;
    uniform float uDim;
    varying float vBug;
    varying float vFall;
    varying vec3 vColor;
    varying vec2 vUv;
    varying vec3 vN;
    varying float vY;
    varying float vH;
    varying float vWX;
    varying float vIdx;

    float line(float d, float w) {
        float aa = fwidth(d) + 0.0001;
        return 1.0 - smoothstep(w - aa, w + aa, d);
    }

    void main() {
        float isTop = step(0.5, vN.y);
        vec2 d2 = min(vUv, 1.0 - vUv) * ${BAR.toFixed(2)};
        float lw = 0.04;
        float intensity;

        if (isTop > 0.5) {
            float edge = line(min(d2.x, d2.y), lw);
            intensity = 0.7 + edge * 1.5;
        } else {
            float edge = line(min(d2.x, (1.0 - vY) * vH), lw);
            float band = line(abs(fract(vY * vH * 2.0) - 0.5), 0.03) * 0.22;
            float y01 = clamp(vY, 0.0, 1.0);
            float body = mix(0.04, 0.3, pow(y01, 1.6));
            intensity = body + band * y01 + edge * 1.6;
        }

        float sweepX = mod(uTime * 9.0, ${(HALF_W * 2 + 40).toFixed(2)}) - ${(HALF_W + 20).toFixed(2)};
        float sd = (vWX - sweepX) / 2.2;
        float sweep = exp(-sd * sd) * uSweep;
        intensity *= 1.0 + sweep * 1.4;

        vec3 color = max(vColor * intensity, vec3(0.0));
        float hovered = 1.0 - step(0.5, abs(vIdx - uHover));
        color = mix(color, vec3(2.2, 2.2, 2.2) * (0.35 + intensity * 0.5), hovered);

        float pulse = 0.72 + 0.28 * sin(uTime * 10.0 + vIdx * 1.7);
        float glitch = step(0.55, fract(vY * vH * 1.5 - uTime * 3.0));
        vec3 bug = vec3(2.4, 0.1, 0.22) * (0.25 + intensity * 0.7 + glitch * 0.35) * pulse;
        color = mix(color * uDim, bug, step(0.5, vBug));
        // Hot flash while a building comes down.
        color += vec3(2.4, 0.9, 0.15) * vFall * (1.0 - vFall) * 3.0;

        gl_FragColor = vec4(color, 1.0);
    }
`;

const TRAIL_VERTEX = /* glsl */ `
    varying vec2 vUv;
    void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

const TRAIL_FRAGMENT = /* glsl */ `
    uniform vec3 uColor;
    varying vec2 vUv;
    void main() {
        float fade = pow(clamp(vUv.x, 0.0, 1.0), 2.5);
        float soft = 1.0 - pow(abs(vUv.y - 0.5) * 2.0, 3.0);
        gl_FragColor = vec4(uColor * fade * soft, 1.0);
    }
`;

interface BarsProps {
    days: ContributionDay[];
    hovered: ContributionDay | null;
    onHover: (day: ContributionDay | null) => void;
    animate: boolean;
    phase: GamePhase;
    world: React.RefObject<THREE.Group | null>;
    onHud: (hud: GameHud) => void;
    onEnd: (result: GameResult, score: number) => void;
    onCatch: (clientX: number, clientY: number) => void;
    onMiss: (clientX: number, clientY: number, magnitude: number) => void;
}

const newRound = () => ({
    time: GAME_SECONDS,
    spawn: 1.6,
    score: 0,
    misses: 0,
    burst: 0,
    collapse: -1,
    hudKey: "",
});

const Bars = ({ days, hovered, onHover, animate, phase, world, onHud, onEnd, onCatch, onMiss }: BarsProps) => {
    const meshRef = useRef<THREE.InstancedMesh>(null);
    const materialRef = useRef<THREE.ShaderMaterial>(null);
    const gl = useThree((state) => state.gl);
    const camera = useThree((state) => state.camera);
    const game = useRef(newRound());

    const active = useMemo(() => days.filter((d) => d.contributionCount > 0), [days]);

    const geometry = useMemo(() => {
        const counts = active.map((d) => d.contributionCount).sort((a, b) => a - b);
        const max = counts[counts.length - 1] ?? 1;
        const hot = Math.max(counts[Math.floor(counts.length * 0.95)] ?? Infinity, 4);

        const geo = new THREE.BoxGeometry(BAR, 1, BAR);
        geo.translate(0, 0.5, 0);
        const colors = new Float32Array(active.length * 3);
        const ids = new Float32Array(active.length);
        active.forEach((day, i) => {
            colors.set(barColor(day.contributionCount, max, hot), i * 3);
            ids[i] = i;
        });
        geo.setAttribute("aColor", new THREE.InstancedBufferAttribute(colors, 3));
        geo.setAttribute("aIdx", new THREE.InstancedBufferAttribute(ids, 1));
        geo.setAttribute("aBug", new THREE.InstancedBufferAttribute(new Float32Array(active.length), 1));
        geo.setAttribute("aFall", new THREE.InstancedBufferAttribute(new Float32Array(active.length), 1));
        return geo;
    }, [active]);

    // Seconds since each day was infected; -1 means clean.
    const bugAge = useMemo(() => new Float32Array(active.length).fill(-1), [active]);
    // Builds knocked down by a misclick this round.
    const destroyed = useMemo(() => new Uint8Array(active.length), [active]);

    const neighbours = useMemo(() => {
        const byCell = new Map<number, number>();
        active.forEach((day, i) => byCell.set(day.x * 10 + day.y, i));
        return active.map((day) =>
            [
                [day.x - 1, day.y],
                [day.x + 1, day.y],
                [day.x, day.y - 1],
                [day.x, day.y + 1],
            ]
                .map(([x, y]) => (y < 0 || y >= DEPTH ? undefined : byCell.get(x * 10 + y)))
                .filter((i): i is number => i !== undefined)
        );
    }, [active]);

    const setBug = (index: number, infected: boolean) => {
        bugAge[index] = infected ? 0 : -1;
        const attribute = geometry.getAttribute("aBug") as THREE.InstancedBufferAttribute;
        attribute.setX(index, infected ? 1 : 0);
        attribute.needsUpdate = true;
    };

    const infectRandom = (candidates?: number[]) => {
        const pool = (candidates ?? active.map((_, i) => i)).filter((i) => bugAge[i] < 0 && !destroyed[i]);
        if (pool.length > 0) setBug(pool[Math.floor(Math.random() * pool.length)], true);
    };

    const resetBoard = () => {
        for (let i = 0; i < active.length; i++) setBug(i, false);
        destroyed.fill(0);
        const fall = geometry.getAttribute("aFall") as THREE.InstancedBufferAttribute;
        (fall.array as Float32Array).fill(0);
        fall.needsUpdate = true;
        if (materialRef.current) materialRef.current.uniforms.uCollapse.value = 0;
        game.current = newRound();
    };

    // Start or clear a round when the phase changes.
    useEffect(() => {
        if (phase === "playing") {
            resetBoard();
            for (let i = 0; i < START_BUGS; i++) infectRandom();
        } else if (phase === "idle") {
            resetBoard();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [phase, active]);

    // A tap derezzes the nearest bug on screen, so small bars stay hittable on touch screens.
    // A tap that lands on a clean build instead knocks it down.
    useEffect(() => {
        if (phase !== "playing") return;
        const element = gl.domElement;
        const point = new THREE.Vector3();
        let down: { x: number; y: number; t: number } | null = null;

        const nearest = (e: PointerEvent, reach: number, wanted: (i: number) => boolean) => {
            const rect = element.getBoundingClientRect();
            let best = -1;
            let bestDistance = reach;
            for (let i = 0; i < active.length; i++) {
                if (!wanted(i)) continue;
                const [x, z] = dayPosition(active[i]);
                const natural = barHeight(active[i].contributionCount);
                const height = bugAge[i] >= 0 ? Math.max(natural, BUG_MIN_HEIGHT) : natural;
                for (const y of [height, height / 2, 0]) {
                    point.set(x, y, z).project(camera);
                    const px = rect.left + ((point.x + 1) / 2) * rect.width;
                    const py = rect.top + ((1 - point.y) / 2) * rect.height;
                    const distance = Math.hypot(px - e.clientX, py - e.clientY);
                    if (distance < bestDistance) {
                        bestDistance = distance;
                        best = i;
                    }
                }
            }
            return best;
        };

        const onDown = (e: PointerEvent) => {
            down = { x: e.clientX, y: e.clientY, t: performance.now() };
        };
        const onUp = (e: PointerEvent) => {
            if (!down) return;
            const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
            const held = performance.now() - down.t;
            down = null;
            if (moved > 8 || held > 600) return; // that was a drag, not a tap
            const state = game.current;
            if (state.collapse >= 0) return;

            const mouse = e.pointerType === "mouse";
            const bug = nearest(e, mouse ? 28 : 44, (i) => bugAge[i] >= 0);
            if (bug >= 0) {
                setBug(bug, false);
                state.score += 1;
                onCatch(e.clientX, e.clientY);
                return;
            }

            const clean = nearest(e, mouse ? 14 : 20, (i) => bugAge[i] < 0 && !destroyed[i]);
            if (clean < 0) return; // empty floor: no harm done
            destroyed[clean] = 1;
            state.misses += 1;
            state.burst = 1;
            const magnitude = QUAKE_STEPS[Math.min(state.misses, QUAKE_STEPS.length) - 1];
            if (state.misses >= QUAKE_STEPS.length) state.collapse = 0;
            onMiss(e.clientX, e.clientY, magnitude);
        };

        element.addEventListener("pointerdown", onDown);
        element.addEventListener("pointerup", onUp);
        return () => {
            element.removeEventListener("pointerdown", onDown);
            element.removeEventListener("pointerup", onUp);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [phase, active, gl, camera]);

    const uniforms = useMemo(
        () => ({
            uTime: { value: 0 },
            uGrow: { value: 0 },
            uSweep: { value: 1 },
            uHover: { value: -1 },
            uDim: { value: 1 },
            uShake: { value: 0 },
            uCollapse: { value: 0 },
        }),
        []
    );

    useLayoutEffect(() => {
        const mesh = meshRef.current;
        if (!mesh) return;
        const m = new THREE.Matrix4();
        active.forEach((day, i) => {
            const [x, z] = dayPosition(day);
            m.makeScale(1, barHeight(day.contributionCount), 1).setPosition(x, 0, z);
            mesh.setMatrixAt(i, m);
        });
        mesh.instanceMatrix.needsUpdate = true;
        mesh.computeBoundingSphere();
    }, [active]);

    useEffect(() => () => geometry.dispose(), [geometry]);

    useFrame((_, delta) => {
        const material = materialRef.current;
        if (!material) return;
        const u = material.uniforms;
        const playing = phase === "playing";
        const state = game.current;
        const step = Math.min(delta, 0.1);
        u.uSweep.value = animate && !playing ? 1 : 0;
        u.uHover.value = hovered && !playing ? active.indexOf(hovered) : -1;
        u.uDim.value += ((phase === "idle" ? 1 : 0.4) - u.uDim.value) * Math.min(1, delta * 6);
        if (animate) {
            u.uTime.value += delta;
            u.uGrow.value = Math.min(1, u.uGrow.value + delta / 1.8);
        } else {
            u.uGrow.value = 1;
        }

        // Quake: a standing tremor that grows with each misclick, a jolt on impact, and the big one.
        state.burst *= Math.exp(-step * 3.5);
        const collapsing = playing && state.collapse >= 0;
        const tremor = playing ? Math.pow(state.misses / QUAKE_STEPS.length, 2) * 0.45 : 0;
        const shake = animate ? (collapsing ? 1.5 : tremor + state.burst * (0.25 + state.misses * 0.12)) : 0;
        u.uShake.value = shake;
        if (world.current) {
            const t = u.uTime.value;
            world.current.position.set(
                Math.sin(t * 41) * shake * 0.35,
                Math.abs(Math.sin(t * 53)) * shake * 0.12,
                Math.cos(t * 47) * shake * 0.3
            );
        }

        // Knocked-down builds sink over about half a second.
        const fall = geometry.getAttribute("aFall") as THREE.InstancedBufferAttribute;
        for (let i = 0; i < destroyed.length; i++) {
            if (destroyed[i] && fall.getX(i) < 1) {
                fall.setX(i, Math.min(1, fall.getX(i) + step / 0.5));
                fall.needsUpdate = true;
            }
        }

        if (!playing) return;

        if (collapsing) {
            state.collapse += step;
            u.uCollapse.value = Math.min(1, state.collapse / (COLLAPSE_SECONDS * 0.75));
            if (state.collapse >= COLLAPSE_SECONDS) onEnd("collapsed", state.score);
            return;
        }

        state.time -= step;
        state.spawn -= step;
        if (state.spawn <= 0) {
            infectRandom();
            // Bugs arrive faster as the round goes on.
            state.spawn = 0.7 + 0.9 * Math.max(0, state.time / GAME_SECONDS);
        }

        let bugs = 0;
        for (let i = 0; i < bugAge.length; i++) {
            if (bugAge[i] < 0) continue;
            bugAge[i] += step;
            if (bugAge[i] > SPREAD_SECONDS) {
                bugAge[i] = 0.001;
                infectRandom(neighbours[i]);
            }
        }
        for (let i = 0; i < bugAge.length; i++) if (bugAge[i] >= 0) bugs++;

        const seconds = Math.max(0, Math.ceil(state.time));
        const magnitude = state.misses > 0 ? QUAKE_STEPS[Math.min(state.misses, QUAKE_STEPS.length) - 1] : 0;
        const hudKey = `${seconds}|${state.score}|${bugs}|${magnitude}`;
        if (hudKey !== state.hudKey) {
            state.hudKey = hudKey;
            onHud({ seconds, score: state.score, bugs, magnitude });
        }
        if (bugs >= BREACH_LIMIT) onEnd("lost", state.score);
        else if (state.time <= 0) onEnd("won", state.score);
    });

    const handleMove = (e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        if (phase !== "idle") return;
        const day = e.instanceId === undefined ? null : active[e.instanceId] ?? null;
        if (day !== hovered) onHover(day);
    };

    if (active.length === 0) return null;

    return (
        <instancedMesh
            ref={meshRef}
            args={[geometry, undefined, active.length]}
            onPointerMove={handleMove}
            onPointerOut={() => onHover(null)}
        >
            <shaderMaterial
                ref={materialRef}
                uniforms={uniforms}
                vertexShader={BAR_VERTEX}
                fragmentShader={BAR_FRAGMENT}
                toneMapped={false}
            />
        </instancedMesh>
    );
};

/** A faint pad under every day of the year, so quiet weeks still read as part of the calendar. */
const Tiles = ({ days }: { days: ContributionDay[] }) => {
    const meshRef = useRef<THREE.InstancedMesh>(null);

    useLayoutEffect(() => {
        const mesh = meshRef.current;
        if (!mesh) return;
        const m = new THREE.Matrix4();
        const flat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
        const scale = new THREE.Vector3(1, 1, 1);
        days.forEach((day, i) => {
            const [x, z] = dayPosition(day);
            m.compose(new THREE.Vector3(x, 0.02, z), flat, scale);
            mesh.setMatrixAt(i, m);
        });
        mesh.instanceMatrix.needsUpdate = true;
        mesh.computeBoundingSphere();
    }, [days]);

    return (
        <instancedMesh ref={meshRef} args={[undefined, undefined, days.length]}>
            <planeGeometry args={[BAR, BAR]} />
            <meshBasicMaterial color="#0d5a78" transparent opacity={0.28} depthWrite={false} toneMapped={false} />
        </instancedMesh>
    );
};

/** Glowing outline around the year's footprint. */
const Rim = () => {
    const geometry = useMemo(() => {
        const x = HALF_W + 0.6;
        const z = HALF_D + 0.6;
        return new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(-x, 0.03, -z),
            new THREE.Vector3(x, 0.03, -z),
            new THREE.Vector3(x, 0.03, z),
            new THREE.Vector3(-x, 0.03, z),
        ]);
    }, []);
    const color = useMemo(() => new THREE.Color().setRGB(...CYAN), []);

    useEffect(() => () => geometry.dispose(), [geometry]);

    return (
        <lineLoop geometry={geometry}>
            <lineBasicMaterial color={color} toneMapped={false} />
        </lineLoop>
    );
};

const TRAIL_LENGTH = 9;

interface LightCycleProps {
    lane: number;
    color: RGB;
    speed: number;
    direction: 1 | -1;
    offset: number;
}

const LightCycle = ({ lane, color, speed, direction, offset }: LightCycleProps) => {
    const groupRef = useRef<THREE.Group>(null);
    const bound = HALF_W + 16;
    const uniforms = useMemo(() => ({ uColor: { value: new THREE.Color().setRGB(...color) } }), [color]);
    const headColor = useMemo(() => new THREE.Color().setRGB(...mix(color, [2, 2, 2], 0.5)), [color]);

    useFrame((_, delta) => {
        const group = groupRef.current;
        if (!group) return;
        group.position.x += speed * delta * direction;
        if (group.position.x * direction > bound) group.position.x = -bound * direction;
    });

    return (
        <group ref={groupRef} position={[(offset - bound) * direction, 0.22, lane * GAP]} scale={[direction, 1, 1]}>
            <mesh position={[-TRAIL_LENGTH / 2, 0, 0]}>
                <planeGeometry args={[TRAIL_LENGTH, 0.4]} />
                <shaderMaterial
                    uniforms={uniforms}
                    vertexShader={TRAIL_VERTEX}
                    fragmentShader={TRAIL_FRAGMENT}
                    transparent
                    depthWrite={false}
                    blending={THREE.AdditiveBlending}
                    side={THREE.DoubleSide}
                    toneMapped={false}
                />
            </mesh>
            <mesh>
                <boxGeometry args={[0.5, 0.4, 0.1]} />
                <meshBasicMaterial color={headColor} toneMapped={false} />
            </mesh>
        </group>
    );
};

/** Pulls the camera back far enough to frame the whole year at the current aspect ratio. */
const CameraRig = ({ playing }: { playing: boolean }) => {
    const camera = useThree((state) => state.camera);
    const aspect = useThree((state) => state.size.width / state.size.height);

    useEffect(() => {
        const fit = (HALF_W + 3) / (Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * aspect);
        // A round needs every day on screen, so it may pull back further than the idle view.
        const distance = THREE.MathUtils.clamp(fit, 40, playing ? 115 : 66);
        camera.position.set(0, playing ? 0.62 : 0.48, 0.88).normalize().multiplyScalar(distance);
        camera.lookAt(0, 1.5, 0);
    }, [camera, aspect, playing]);

    return null;
};

interface SceneProps {
    data: ContributionsData;
    hovered: ContributionDay | null;
    onHover: (day: ContributionDay | null) => void;
    animate: boolean;
    lowPower: boolean;
    phase: GamePhase;
    onHud: (hud: GameHud) => void;
    onEnd: (result: GameResult, score: number) => void;
    onCatch: (clientX: number, clientY: number) => void;
    onMiss: (clientX: number, clientY: number, magnitude: number) => void;
}

const Scene = ({ data, hovered, onHover, animate, lowPower, phase, onHud, onEnd, onCatch, onMiss }: SceneProps) => {
    const days = useMemo(() => data.contributions.flat().filter(Boolean), [data]);
    const playing = phase === "playing";
    const world = useRef<THREE.Group>(null);

    return (
        <>
            <color attach="background" args={[BACKGROUND]} />
            <fog attach="fog" args={[BACKGROUND, 55, 220]} />
            <ambientLight intensity={0.6} />

            <CameraRig playing={playing} />

            {/* Polished floor that mirrors the bars */}
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[420, 420]} />
                <MeshReflectorMaterial
                    resolution={lowPower ? 512 : 1024}
                    blur={[320, 90]}
                    mixBlur={0.9}
                    mixStrength={14}
                    roughness={1}
                    depthScale={1}
                    minDepthThreshold={0.4}
                    maxDepthThreshold={1.4}
                    color="#05090d"
                    metalness={0.6}
                />
            </mesh>

            <Grid
                position={[0, 0.01, 0]}
                infiniteGrid
                cellSize={GAP}
                cellThickness={0.6}
                cellColor="#0c3b4d"
                sectionSize={GAP * 7}
                sectionThickness={1}
                sectionColor="#1596b8"
                fadeDistance={120}
                fadeStrength={2.2}
            />

            {/* Everything that shakes in a quake; the floor and grid stay put */}
            <group ref={world}>
                <Tiles days={days} />
                <Rim />
                <Bars
                    days={days}
                    hovered={hovered}
                    onHover={onHover}
                    animate={animate}
                    phase={phase}
                    world={world}
                    onHud={onHud}
                    onEnd={onEnd}
                    onCatch={onCatch}
                    onMiss={onMiss}
                />
            </group>

            {animate && phase === "idle" && (
                <>
                    <LightCycle lane={-5} color={CYAN} speed={26} direction={1} offset={0} />
                    <LightCycle lane={-2} color={ORANGE} speed={34} direction={-1} offset={30} />
                    <LightCycle lane={1} color={CYAN} speed={40} direction={1} offset={55} />
                    <LightCycle lane={3} color={ICE} speed={22} direction={-1} offset={12} />
                    <LightCycle lane={5} color={ORANGE} speed={30} direction={1} offset={70} />
                </>
            )}

            <OrbitControls
                target={[0, 1.5, 0]}
                autoRotate={animate && phase === "idle"}
                autoRotateSpeed={0.6}
                enablePan={false}
                enableZoom={!playing}
                enableDamping
                maxPolarAngle={Math.PI / 2.15}
                minPolarAngle={0.2}
                maxDistance={120}
                minDistance={12}
            />

            <EffectComposer>
                <Bloom mipmapBlur luminanceThreshold={0.85} luminanceSmoothing={0.2} intensity={0.9} radius={0.75} />
                <Vignette eskil={false} offset={0.25} darkness={0.7} />
            </EffectComposer>
        </>
    );
};

const FRAME = "w-full h-[400px] md:h-[600px] rounded-xl border border-cyan-400/20 overflow-hidden relative";

export default function GitHubActivityFun({ username }: GitHubActivityFunProps) {
    const [data, setData] = useState<ContributionsData | null>(null);
    const [loading, setLoading] = useState(true);
    const [hoveredDay, setHoveredDay] = useState<ContributionDay | null>(null);
    const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
    const [inView, setInView] = useState(false);
    const [reducedMotion, setReducedMotion] = useState(false);
    const [lowPower, setLowPower] = useState(false);
    const [phase, setPhase] = useState<GamePhase>("idle");
    const [hud, setHud] = useState<GameHud>({ seconds: GAME_SECONDS, score: 0, bugs: 0, magnitude: 0 });
    const [pops, setPops] = useState<Pop[]>([]);
    const [topCatch, setTopCatch] = useState<Cve | null>(null);
    const deck = useRef<Cve[]>([]);
    const popKey = useRef(0);
    const [best, setBest] = useState(0);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        setBest(Number(window.localStorage.getItem(BEST_KEY)) || 0);
    }, []);

    const startGame = () => {
        setHoveredDay(null);
        setPops([]);
        setTopCatch(null);
        deck.current = [];
        setHud({ seconds: GAME_SECONDS, score: 0, bugs: START_BUGS, magnitude: 0 });
        setPhase("playing");
    };

    const endGame = (result: GameResult, score: number) => {
        setPhase(result);
        setHud((current) => ({ ...current, score }));
        setBest((previous) => {
            const next = Math.max(previous, score);
            window.localStorage.setItem(BEST_KEY, String(next));
            return next;
        });
    };

    // Show a short-lived label where the player tapped, kept inside the frame.
    const addPop = (clientX: number, clientY: number, content: Pick<Pop, "cve" | "magnitude">) => {
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect) return;
        const key = ++popKey.current;
        const x = Math.min(Math.max(clientX - rect.left, 130), Math.max(130, rect.width - 130));
        const y = Math.max(clientY - rect.top - 14, 120);
        setPops((current) => [...current.slice(-3), { key, x, y, ...content }]);
        window.setTimeout(() => setPops((current) => current.filter((pop) => pop.key !== key)), 2600);
    };

    const handleCatch = (clientX: number, clientY: number) => {
        if (deck.current.length === 0) {
            deck.current = [...CVES].sort(() => Math.random() - 0.5);
        }
        const cve = deck.current.pop()!;
        setTopCatch((current) => (current && current.cvss >= cve.cvss ? current : cve));
        addPop(clientX, clientY, { cve });
    };

    const handleMiss = (clientX: number, clientY: number, magnitude: number) => {
        setHud((current) => ({ ...current, magnitude }));
        addPop(clientX, clientY, { magnitude });
    };

    useEffect(() => {
        async function fetchData() {
            try {
                const response = await fetch(`https://github-contributions-api.jogruber.de/v4/${username}?y=last`);
                if (!response.ok) throw new Error("Connection Timeout");
                const json = await response.json();
                setData(normalizeContributions(json));
            } catch (error) {
                console.error("Uplink Error", error);
            } finally {
                setLoading(false);
            }
        }
        fetchData();
    }, [username]);

    useEffect(() => {
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        const narrow = window.matchMedia("(max-width: 768px)");
        const sync = () => {
            setReducedMotion(motion.matches);
            setLowPower(narrow.matches);
        };
        sync();
        motion.addEventListener("change", sync);
        narrow.addEventListener("change", sync);
        return () => {
            motion.removeEventListener("change", sync);
            narrow.removeEventListener("change", sync);
        };
    }, []);

    // Only render frames while the scene is on screen.
    useEffect(() => {
        const node = containerRef.current;
        if (!node) return;
        const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin: "100px" });
        observer.observe(node);
        return () => observer.disconnect();
    }, [data]);

    useEffect(() => {
        document.body.style.cursor = hoveredDay && phase === "idle" ? "pointer" : "auto";
        return () => {
            document.body.style.cursor = "auto";
        };
    }, [hoveredDay, phase]);

    if (loading) {
        return (
            <div className={`${FRAME} flex items-center justify-center`} style={{ background: BACKGROUND }}>
                <div className="relative">
                    <div className="w-16 h-16 border-4 border-cyan-500/20 border-t-cyan-500 rounded-full animate-spin" />
                    <div className="absolute inset-0 flex items-center justify-center text-[10px] font-mono text-cyan-400 animate-pulse uppercase">
                        Syncing...
                    </div>
                </div>
            </div>
        );
    }

    if (!data) return null;

    return (
        <div
            ref={containerRef}
            className={`${FRAME} ${phase === "playing" ? "cursor-crosshair" : "cursor-grab active:cursor-grabbing"}`}
            style={{ background: BACKGROUND }}
            onPointerMove={(e) => {
                if (containerRef.current) {
                    const rect = containerRef.current.getBoundingClientRect();
                    setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
                }
            }}
        >
            {/* Overlay UI elements */}
            <div className="absolute top-4 left-5 md:top-5 md:left-6 z-10 pointer-events-none">
                <h3 className="text-[13px] md:text-[15px] font-mono text-white uppercase tracking-widest font-bold">
                    Git Activity Matrix
                </h3>
                <div className="text-[11px] font-mono text-cyan-300 mt-1 uppercase tracking-widest">
                    {phase === "playing"
                        ? "Tap the red bugs. Spare the clean builds."
                        : `${data.totalContributions} total commits detected`}
                </div>
            </div>

            {/* Bug hunt: start button, live HUD, result */}
            <div className="absolute bottom-4 right-5 sm:bottom-auto sm:top-5 md:right-6 z-10 font-mono text-[11px] uppercase tracking-widest">
                {phase === "idle" && (
                    <button
                        type="button"
                        onClick={startGame}
                        className="flex items-center gap-2 px-3 py-2 rounded-md border border-cyan-400/40 bg-black/50 text-cyan-200 uppercase tracking-widest cursor-pointer transition-colors hover:border-cyan-300 hover:text-white"
                    >
                        <Bug size={14} aria-hidden="true" />
                        Hunt bugs
                    </button>
                )}
                {phase === "playing" && (
                    <div className="flex flex-col items-end gap-2 text-white/80" aria-live="off">
                        <div className="flex items-center gap-4">
                            <span>
                                Time <span className="text-white tabular-nums">0:{String(hud.seconds).padStart(2, "0")}</span>
                            </span>
                            <span>
                                Derezzed <span className="text-cyan-300 tabular-nums">{hud.score}</span>
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="text-white/60">Breach</span>
                            <span className="flex gap-[3px]" aria-label={`${hud.bugs} of ${BREACH_LIMIT} bugs active`}>
                                {Array.from({ length: BREACH_LIMIT }, (_, i) => (
                                    <span
                                        key={i}
                                        className="w-[6px] h-3 rounded-[1px]"
                                        style={{ background: i < hud.bugs ? "#ff4d6d" : "rgba(255,255,255,0.14)" }}
                                    />
                                ))}
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="text-white/60">
                                Quake{" "}
                                <span className="tabular-nums" style={{ color: hud.magnitude ? "#ff8a1f" : undefined }}>
                                    M {hud.magnitude.toFixed(1)}
                                </span>
                            </span>
                            <span className="flex gap-[3px]" aria-hidden="true">
                                {QUAKE_STEPS.map((step) => (
                                    <span
                                        key={step}
                                        className="w-[6px] h-3 rounded-[1px]"
                                        style={{ background: hud.magnitude >= step ? "#ff8a1f" : "rgba(255,255,255,0.14)" }}
                                    />
                                ))}
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={() => setPhase("idle")}
                            className="text-white/60 uppercase tracking-widest underline underline-offset-4 cursor-pointer hover:text-white"
                        >
                            Quit
                        </button>
                    </div>
                )}
            </div>

            {/* Labels for each catch (the CVE it was) and each misclick */}
            {pops.map((pop) => {
                const tone = pop.cve ? severity(pop.cve.cvss) : { label: "Collateral damage", color: "#ff8a1f" };
                return (
                    <div key={pop.key} className="git-pop" style={{ left: pop.x, top: pop.y, borderColor: tone.color }}>
                        <div className="git-pop-chip" style={{ color: tone.color }}>
                            {pop.cve ? `${tone.label} · CVSS ${pop.cve.cvss.toFixed(1)}` : tone.label}
                        </div>
                        <div className="git-pop-title">{pop.cve ? pop.cve.name : "Clean build destroyed"}</div>
                        <div className="git-pop-meta">
                            {pop.cve ? pop.cve.id : `Quake now magnitude ${pop.magnitude?.toFixed(1)}`}
                        </div>
                        {pop.cve && <div className="git-pop-impact">{pop.cve.impact}</div>}
                    </div>
                );
            })}

            {(phase === "won" || phase === "lost" || phase === "collapsed") && (
                <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-black/55">
                    <div
                        role="status"
                        className="w-full max-w-[340px] rounded-lg border border-cyan-400/40 bg-[#03060a]/95 px-6 py-5 text-center font-mono"
                    >
                        <div
                            className="text-[15px] font-bold uppercase tracking-widest"
                            style={{ color: phase === "won" ? "#7fe9ff" : "#ff4d6d" }}
                        >
                            {phase === "won" ? "Grid secured" : phase === "lost" ? "Grid compromised" : "Grid collapsed"}
                        </div>
                        <p className="mt-2 mb-0 text-[12px] text-white/70">
                            {phase === "won"
                                ? `You held the line for ${GAME_SECONDS} seconds.`
                                : phase === "lost"
                                  ? `${BREACH_LIMIT} bugs were live at once.`
                                  : `Magnitude ${QUAKE_STEPS[QUAKE_STEPS.length - 1].toFixed(1)}. Too many clean builds went down.`}
                        </p>
                        {topCatch && (
                            <p className="mt-2 mb-0 text-[11px] text-white/60">
                                Worst bug squashed: <span className="text-white">{topCatch.name}</span>, CVSS{" "}
                                {topCatch.cvss.toFixed(1)}
                            </p>
                        )}
                        <div className="mt-4 flex justify-center gap-8 text-[11px] uppercase tracking-widest text-white/60">
                            <span>
                                Derezzed
                                <span className="block text-[22px] text-white tabular-nums">{hud.score}</span>
                            </span>
                            <span>
                                Best
                                <span className="block text-[22px] text-cyan-300 tabular-nums">{best}</span>
                            </span>
                        </div>
                        <div className="mt-5 flex justify-center gap-3 text-[11px]">
                            <button
                                type="button"
                                onClick={startGame}
                                className="px-3 py-2 rounded-md border border-cyan-300 bg-cyan-400/15 text-white uppercase tracking-widest cursor-pointer hover:bg-cyan-400/25"
                            >
                                Play again
                            </button>
                            <button
                                type="button"
                                onClick={() => setPhase("idle")}
                                className="px-3 py-2 rounded-md border border-white/25 text-white/80 uppercase tracking-widest cursor-pointer hover:text-white hover:border-white/50"
                            >
                                Back to matrix
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div
                className={`absolute bottom-4 left-5 md:left-6 z-10 pointer-events-none items-center gap-2 text-[11px] font-mono text-white/60 uppercase tracking-widest ${
                    phase === "playing" ? "hidden sm:flex" : "flex"
                }`}
            >
                <span>Less</span>
                {LEGEND.map((color) => (
                    <span key={color} className="w-3 h-3 rounded-[2px]" style={{ background: color }} />
                ))}
                <span>More</span>
            </div>

            <div className="absolute bottom-4 right-5 md:right-6 z-10 pointer-events-none hidden sm:block">
                <div className="text-[11px] font-mono text-white/50 uppercase tracking-widest text-right">
                    {phase === "playing" ? "Drag to rotate" : "Drag to rotate · Scroll to zoom"}
                </div>
            </div>

            <Canvas
                flat
                dpr={[1, 1.75]}
                frameloop={inView ? "always" : "never"}
                camera={{ position: [0, 26, 48], fov: FOV, near: 0.5, far: 400 }}
                gl={{ antialias: false, powerPreference: "high-performance" }}
            >
                <Scene
                    data={data}
                    hovered={hoveredDay}
                    onHover={setHoveredDay}
                    animate={!reducedMotion}
                    lowPower={lowPower}
                    phase={phase}
                    onHud={setHud}
                    onEnd={endGame}
                    onCatch={handleCatch}
                    onMiss={handleMiss}
                />
            </Canvas>

            {/* Custom Interactive Tooltip Overlay */}
            {hoveredDay && phase === "idle" && (
                <div
                    className="absolute z-50 pointer-events-none bg-black/85 backdrop-blur-md border border-cyan-400/50 px-4 py-3 rounded-lg font-mono text-[12px] text-white min-w-[190px] transform -translate-x-1/2 -translate-y-full"
                    style={{ left: mousePos.x, top: mousePos.y - 20 }}
                >
                    <div className="flex flex-col gap-2">
                        <div className="flex justify-between items-center gap-4">
                            <span className="text-white/60 uppercase text-[10px] tracking-widest">Origin</span>
                            <span className="text-white/90">{hoveredDay.date}</span>
                        </div>
                        <div className="flex justify-between items-center gap-4">
                            <span className="text-white/60 uppercase text-[10px] tracking-widest">Payload</span>
                            <span className="text-cyan-300 font-bold">
                                {hoveredDay.contributionCount} Commits
                            </span>
                        </div>
                        <div className="pt-2 border-t border-white/10 text-[10px] text-white/50">
                            [ DEREZZING BUGS... ]
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

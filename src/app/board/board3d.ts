/**
 * RingWise: the 3D view, drawn with Three.js.
 *
 * The same layout as the 2D view, turned into a scene: glass rings made by spinning a rounded
 * profile (LatheGeometry), brass pegs, a stone base, and a warm light from the front. The play
 * screen loads this file only when a player picks 3D, so Three.js stays out of the 2D game.
 * The scene renders only when something moves, and dragging the background turns the camera a
 * little within limits, so the board can never end up on its side.
 */

import {
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  PMREMGenerator,
  Raycaster,
  Scene,
  ShadowMaterial,
  SRGBColorSpace,
  Sprite,
  SphereGeometry,
  SpriteMaterial,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { pegName, stacks, topDisk, type Board, type Move } from "./pegs";
import {
  BOARD_WIDTH,
  COMPACT_WIDTH,
  DISK_COLORS,
  ease,
  layout,
  movePath,
  restingPoint,
  type Layout,
} from "./layout";
import type { BoardView } from "./view";

/** Board units (the 2D view's numbers) per scene unit. */
const UNIT = 100;
const PEG_RADIUS = 0.075;

/** A disk's cross-section, a rounded rectangle, spun around the peg to make a ring. */
function ringGeometry(outer: number, height: number): LatheGeometry {
  const inner = PEG_RADIUS + 0.05;
  const round = Math.min(height * 0.48, (outer - inner) * 0.45);
  const points: Vector2[] = [];
  // Once around the cross-section: out along the bottom, up the outside, back along the top
  // and down the inside, so every face points out of the ring.
  const corners: [number, number, number][] = [
    [outer - round, round, -Math.PI / 2],
    [outer - round, height - round, 0],
    [inner + round, height - round, Math.PI / 2],
    [inner + round, round, Math.PI],
  ];
  for (const [cx, cy, from] of corners)
    for (let i = 0; i <= 6; i++) {
      const angle = from + (Math.PI / 2) * (i / 6);
      points.push(
        new Vector2(cx + Math.cos(angle) * round, cy + Math.sin(angle) * round),
      );
    }
  points.push(points[0]!.clone());
  return new LatheGeometry(points, 72);
}

/** A small text sprite, for the peg letters and the numbers on the disks. */
function label(text: string, color: string, size: number): Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d")!;
  context.fillStyle = color;
  context.font =
    "700 84px 'Bricolage Grotesque Variable', system-ui, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, 64, 70);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  const sprite = new Sprite(
    new SpriteMaterial({ map: texture, transparent: true, depthWrite: false }),
  );
  sprite.scale.set(size, size, 1);
  return sprite;
}

/** The 3D board, drawn with Three.js and rendered only when something moves. */
export class Board3D implements BoardView {
  readonly element: HTMLElement;
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(16, 1, 0.1, 240);
  private controls: OrbitControls;
  private world = new Group();
  private shape: Layout = layout(3, 3);
  private board: Board = [];
  private goal = 2;
  private disks: Group[] = [];
  private columnsHit: Mesh[] = [];
  private pegRods: Mesh[] = [];
  private ghost: Mesh | null = null;
  private held: number | null = null;
  private speed = 420;
  private moving = false;
  private frame = 0;
  private raycaster = new Raycaster();
  private resizeObserver: ResizeObserver;

  constructor() {
    this.element = document.createElement("div");
    this.element.className = "board-view board-view-3d";
    // Throws where WebGL is missing, and the play screen falls back to 2D with a note.
    this.renderer = new WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 0.9;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.domElement.setAttribute("aria-hidden", "true");
    this.element.append(this.renderer.domElement);

    const environment = new PMREMGenerator(this.renderer);
    this.scene.environment = environment.fromScene(
      new RoomEnvironment(),
      0.04,
    ).texture;
    environment.dispose();

    this.scene.add(new HemisphereLight("#b8b0ff", "#2a1640", 0.45));
    const sun = new DirectionalLight("#ffd9ae", 2.4);
    sun.position.set(3.5, 9, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, {
      left: -7,
      right: 7,
      top: 6,
      bottom: -4,
      near: 1,
      far: 30,
    });
    sun.shadow.radius = 4;
    this.scene.add(sun);
    const rim = new DirectionalLight("#8fa6ff", 1.1);
    rim.position.set(-6, 5, -6);
    this.scene.add(rim);
    this.scene.add(this.world);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    Object.assign(this.controls, {
      enablePan: false,
      enableZoom: false,
      enableDamping: true,
      dampingFactor: 0.12,
      minPolarAngle: 0.75,
      maxPolarAngle: 1.36,
      minAzimuthAngle: -0.6,
      maxAzimuthAngle: 0.6,
    });
    this.controls.addEventListener("change", () => this.render());
    // A press on a peg is a move, not a turn of the camera.
    this.renderer.domElement.addEventListener(
      "pointerdown",
      (event) => {
        this.controls.enabled =
          this.pegAt(event.clientX, event.clientY) === null;
      },
      { capture: true },
    );
    this.renderer.domElement.addEventListener("dblclick", () =>
      this.frameCamera(),
    );
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.element);
  }

  show(board: Board, pegs: number, goal: number): void {
    const fresh =
      board.length !== this.shape.disks ||
      pegs !== this.shape.pegs ||
      goal !== this.goal;
    this.board = board;
    this.goal = goal;
    this.held = null;
    if (fresh || this.disks.length === 0)
      this.build(layout(pegs, board.length));
    this.placeAll();
    this.hint(null);
    this.render();
  }

  lift(peg: number | null): void {
    this.held = peg;
    this.placeAll();
    if (peg !== null) {
      const disk = topDisk(this.board, peg);
      if (disk >= 0)
        this.place(disk, { x: this.shape.pegX[peg]!, y: this.shape.liftY });
    }
    this.render();
  }

  async move(move: Move, after: Board): Promise<void> {
    const disk = topDisk(this.board, move.from);
    if (disk < 0) return;
    this.hint(null);
    const start = this.boardPoint(disk);
    const level = stacks(after, this.shape.pegs)[move.to]!.length - 1;
    const end = restingPoint(this.shape, move.to, level);
    this.board = after;
    this.held = null;
    if (this.speed === 0) {
      this.placeAll();
      this.render();
      return;
    }
    const path = movePath(start, end, this.shape.liftY);
    const duration =
      this.speed * (0.6 + 0.4 * (Math.abs(end.x - start.x) / this.shape.width));
    this.moving = true;
    await new Promise<void>((resolve) => {
      const began = performance.now();
      const step = (now: number) => {
        const t = Math.min((now - began) / duration, 1);
        this.place(disk, path(ease(t)));
        this.render();
        if (t < 1) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
    });
    this.moving = false;
  }

  hint(move: Move | null): void {
    if (this.ghost) {
      this.world.remove(this.ghost);
      this.ghost.geometry.dispose();
      this.ghost = null;
    }
    this.disks.forEach((group) => this.glow(group, 0));
    if (move) {
      const disk = topDisk(this.board, move.from);
      if (disk >= 0) {
        const level = stacks(this.board, this.shape.pegs)[move.to]!.length;
        const at = restingPoint(this.shape, move.to, level);
        const height = (this.shape.diskHeight / UNIT) * 0.9;
        this.ghost = new Mesh(
          ringGeometry(this.shape.diskWidth[disk]! / 2 / UNIT, height),
          new MeshBasicMaterial({
            color: "#ffffff",
            transparent: true,
            opacity: 0.22,
            depthWrite: false,
          }),
        );
        this.ghost.position
          .copy(this.toScene(at))
          .setY(this.toScene(at).y - height / 2);
        this.world.add(this.ghost);
        this.glow(this.disks[disk]!, 0.35);
      }
    }
    this.render();
  }

  refuse(peg: number): void {
    const rod = this.pegRods[peg];
    if (!rod) return;
    const material = rod.material as MeshStandardMaterial;
    material.emissive.set("#ff3b5c");
    material.emissiveIntensity = 0.9;
    this.render();
    setTimeout(() => {
      material.emissiveIntensity = 0;
      this.render();
    }, 320);
  }

  drag(clientX: number, clientY: number): void {
    if (this.held === null || this.moving) return;
    const disk = topDisk(this.board, this.held);
    const hit = new Vector3();
    this.raycaster.setFromCamera(this.pointer(clientX, clientY), this.camera);
    if (
      !this.raycaster.ray.intersectPlane(
        new Plane(new Vector3(0, 0, 1), 0),
        hit,
      )
    )
      return;
    const x = hit.x * UNIT + this.shape.width / 2;
    const y = Math.min(this.shape.floor - hit.y * UNIT, this.shape.floor - 20);
    this.place(disk, { x, y });
    this.render();
  }

  pegAt(clientX: number, clientY: number): number | null {
    this.raycaster.setFromCamera(this.pointer(clientX, clientY), this.camera);
    const [hit] = this.raycaster.intersectObjects(this.columnsHit, false);
    return hit ? this.columnsHit.indexOf(hit.object as Mesh) : null;
  }

  columns(): DOMRect[] {
    const box = this.renderer.domElement.getBoundingClientRect();
    // The camera may have moved since the last frame, so the matrices are brought up to date.
    this.camera.updateMatrixWorld();
    this.world.updateMatrixWorld();
    return this.columnsHit.map((column) => {
      const corners: Vector3[] = [];
      column.geometry.computeBoundingBox();
      const { min, max } = column.geometry.boundingBox!;
      for (const x of [min.x, max.x])
        for (const y of [min.y, max.y])
          for (const z of [min.z, max.z])
            corners.push(
              new Vector3(x, y, z)
                .applyMatrix4(column.matrixWorld)
                .project(this.camera),
            );
      const xs = corners.map((c) => box.left + ((c.x + 1) / 2) * box.width);
      const ys = corners.map((c) => box.top + ((1 - c.y) / 2) * box.height);
      return new DOMRect(
        Math.min(...xs),
        Math.min(...ys),
        Math.max(...xs) - Math.min(...xs),
        Math.max(...ys) - Math.min(...ys),
      );
    });
  }

  setSpeed(milliseconds: number): void {
    this.speed = milliseconds;
  }

  destroy(): void {
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.renderer.dispose();
    this.element.remove();
  }

  // --- Scene ---
  /** Converts board units (y down from the top) into the scene (y up from the base). */
  private toScene(point: { x: number; y: number }): Vector3 {
    return new Vector3(
      (point.x - this.shape.width / 2) / UNIT,
      (this.shape.floor - point.y) / UNIT,
      0,
    );
  }

  /** The disk's current spot in board units. */
  private boardPoint(disk: number): { x: number; y: number } {
    const at = this.disks[disk]!.position;
    const height = (this.shape.diskHeight / UNIT) * 0.9;
    return {
      x: at.x * UNIT + this.shape.width / 2,
      y: this.shape.floor - (at.y + height / 2) * UNIT,
    };
  }

  private place(disk: number, at: { x: number; y: number }): void {
    const height = (this.shape.diskHeight / UNIT) * 0.9;
    const point = this.toScene(at);
    this.disks[disk]!.position.set(point.x, point.y - height / 2, 0);
  }

  private placeAll(): void {
    stacks(this.board, this.shape.pegs).forEach((stack, peg) =>
      stack.forEach((disk, level) =>
        this.place(disk, restingPoint(this.shape, peg, level)),
      ),
    );
  }

  private glow(group: Group, amount: number): void {
    const body = group.children[0] as Mesh<LatheGeometry, MeshPhysicalMaterial>;
    body.material.emissiveIntensity = 0.06 + amount;
  }

  private pointer(clientX: number, clientY: number): Vector2 {
    const box = this.renderer.domElement.getBoundingClientRect();
    return new Vector2(
      ((clientX - box.left) / box.width) * 2 - 1,
      -((clientY - box.top) / box.height) * 2 + 1,
    );
  }

  /** Builds the scene for a new size: base, pegs, labels, goal ring, and disks. */
  private build(shape: Layout): void {
    this.shape = shape;
    this.world.clear();
    const width = shape.width / UNIT;
    const pegHeight = shape.pegHeight / UNIT;

    const base = new Mesh(
      new RoundedBoxGeometry(width - 0.2, 0.32, 3.5, 4, 0.14),
      new MeshStandardMaterial({
        color: "#221b52",
        roughness: 0.38,
        metalness: 0.2,
        envMapIntensity: 0.5,
      }),
    );
    base.position.y = -0.16;
    base.receiveShadow = true;
    base.castShadow = true;
    const floor = new Mesh(
      new PlaneGeometry(30, 30),
      new ShadowMaterial({ opacity: 0.28 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.33;
    floor.receiveShadow = true;
    this.world.add(base, floor);

    const brass = new MeshStandardMaterial({
      color: "#d9b25e",
      metalness: 1,
      roughness: 0.3,
      envMapIntensity: 0.9,
    });
    this.pegRods = [];
    this.columnsHit = shape.pegX.map((x, peg) => {
      const sceneX = (x - shape.width / 2) / UNIT;
      const rod = new Mesh(
        new CylinderGeometry(PEG_RADIUS, PEG_RADIUS, pegHeight, 24),
        brass.clone(),
      );
      rod.position.set(sceneX, pegHeight / 2, 0);
      rod.castShadow = true;
      const cap = new Mesh(
        new SphereGeometry(PEG_RADIUS, 20, 10),
        rod.material,
      );
      cap.position.y = pegHeight / 2;
      rod.add(cap);
      this.pegRods.push(rod);
      const letter = label(pegName(peg), "#ece8ff", 0.3);
      // On the base's front face, below the disks.
      letter.position.set(sceneX, -0.17, 1.8);
      this.world.add(rod, letter);
      if (peg === this.goal) {
        const ring = new Mesh(
          new TorusGeometry(0.32, 0.016, 8, 64),
          new MeshBasicMaterial({
            color: "#5be0b3",
            transparent: true,
            opacity: 0.85,
          }),
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(sceneX, 0.012, 0);
        this.world.add(ring);
      }
      // An invisible column per peg, which the pointer hits.
      const column = new Mesh(
        new CylinderGeometry(
          width / shape.pegs / 2.1,
          width / shape.pegs / 2.1,
          pegHeight + 1.2,
          12,
        ),
        new MeshBasicMaterial({ visible: false }),
      );
      column.position.set(sceneX, (pegHeight + 1.2) / 2 - 0.2, 0);
      this.world.add(column);
      return column;
    });

    const height = (shape.diskHeight / UNIT) * 0.9;
    this.disks = shape.diskWidth.map((diskWidth, disk) => {
      const color = new Color(DISK_COLORS[disk]!);
      const radius = diskWidth / 2 / UNIT;
      const body = new Mesh(
        ringGeometry(radius, height),
        new MeshPhysicalMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.06,
          roughness: 0.24,
          metalness: 0,
          clearcoat: 1,
          clearcoatRoughness: 0.08,
          envMapIntensity: 0.35,
        }),
      );
      body.castShadow = true;
      body.receiveShadow = true;
      const group = new Group();
      group.add(body);
      if (height > 0.14) {
        const number = label(String(disk + 1), "#1b1745", height * 1.15);
        number.position.set(0, height / 2, radius + 0.02);
        group.add(number);
      }
      this.world.add(group);
      return group;
    });
    this.frameCamera();
  }

  /** Points the camera at the board from the front, far enough for the whole width to fit. */
  private frameCamera(): void {
    const width = this.shape.width / UNIT;
    const height = this.shape.pegHeight / UNIT;
    const aspect = this.camera.aspect || 1.6;
    const halfFov = (this.camera.fov * Math.PI) / 360;
    const fitWidth = (width * 0.6) / (Math.tan(halfFov) * aspect);
    // Half the pegs' height and the hover space above them, plus the base below.
    const fitHeight = (height * 0.66 + 1.05) / Math.tan(halfFov);
    const distance = Math.max(fitWidth, fitHeight);
    const target = new Vector3(0, height * 0.36, 0);
    // A low camera keeps the pegs upright: looking down steeply makes the outer ones lean.
    this.camera.position.set(0, target.y + distance * 0.13, distance);
    this.controls.target.copy(target);
    this.controls.update();
    this.render();
  }

  /** The board width for the view's size: compact under 560 pixels, as in the 2D view. */
  private boardWidth(): number {
    const width = this.element.clientWidth;
    return width > 0 && width < 560 ? COMPACT_WIDTH : BOARD_WIDTH;
  }

  private resize(): void {
    const { clientWidth, clientHeight } = this.element;
    if (!clientWidth || !clientHeight) return;
    if (
      this.disks.length &&
      this.boardWidth() !== this.shape.width &&
      !this.moving
    ) {
      const held = this.held;
      this.build(layout(this.shape.pegs, this.shape.disks, this.boardWidth()));
      this.placeAll();
      if (held !== null) this.lift(held);
    }
    this.renderer.setSize(clientWidth, clientHeight, false);
    this.camera.aspect = clientWidth / clientHeight;
    this.camera.updateProjectionMatrix();
    this.frameCamera();
  }

  private render(): void {
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => {
      // Damping keeps the camera gliding for a moment after a drag.
      if (this.controls.update()) this.render();
      this.renderer.render(this.scene, this.camera);
    });
  }
}

/** The 3D home mandir. Sizes are in scene units (roughly metres). */
export const MANDIR = {
  /** Shape of the on-screen 3D view. */
  viewAspectRatio: 4 / 5,

  minShelves: 1,
  maxShelves: 4,
  defaultShelves: 2,
  slotsPerShelf: 3,

  /** Cabinet dimensions. */
  width: 2.4,
  depth: 0.7,
  shelfSpacing: 0.95,
  boardThickness: 0.06,
  pillarWidth: 0.09,
  /** How far items sit in front of the back panel, as a fraction of depth. */
  itemDepthOffset: 0.08,
  /** Space each item may fill inside its slot, as a fraction of slot width. */
  itemFill: 0.72,

  camera: {
    fov: 35,
    near: 0.1,
    far: 50,
    /** Extra room around the cabinet when fitting it to the view. */
    fitMargin: 1.18,
    /** Left-right swing allowed, in radians either side of centre. */
    maxAzimuth: 0.9,
    /** Angle from straight up: smaller looks down from above. */
    minPolar: 1.05,
    maxPolar: 1.65,
    defaultPolar: 1.45,
    minZoom: 0.55,
    maxZoom: 1.5,
    /** Radians of rotation per point of finger travel. */
    orbitSpeed: 0.006,
    /** Finger travel before a drag starts orbiting (shorter moves count as taps). */
    dragActivate: 10,
  },

  light: {
    ambient: 0.85,
    key: 1.9,
    keyPosition: [2.5, 4, 3.5] as const,
    glow: 0.9,
  },

  /** JPEG quality (0 to 1) of a photo stored for a frame. Lower keeps memory use down. */
  photoQuality: 0.7,
  photoAspect: [4, 5] as const,
  photoFilePrefix: "mandir-photo-",
} as const;

import { normalize, type Settings, type Universe } from './schema.ts'

export type PresetUniverse = Universe

function collection<U extends PresetUniverse>(universe: U, designs: Record<string, Partial<Settings<U>>>) {
  return Object.freeze(Object.entries({ Original: {}, ...designs }).map(([name, overrides]) =>
    Object.freeze({
      id: 'sonova:' + universe + ':' + name.toLowerCase().replaceAll(' ', '-'),
      name, universe, kind: 'official' as const, version: 1 as const,
      snapshot: normalize(universe, overrides),
    }),
  ))
}

// Each design starts from the approved configuration, never the previous selection.
export const official = Object.freeze({
  Ambiente: collection('Ambiente', {
    Ocean: {
      primary: '#1251c7', secondary: '#14d8ef', accent: '#32ffcc', background: '#010b18',
      speed: 82, movement: 120, cameraSpeed: 64, height: 122, depth: 135, ripples: 61,
      shimmer: 72, atmosphere: 136, density: 82, bloom: 118, response: 94, bass: 118, mid: 84,
    },
    Aurora: {
      primary: '#16ec92', secondary: '#964bff', accent: '#458dff', background: '#040919',
      speed: 123, movement: 135, cameraSpeed: 122, height: 109, ripples: 153, depth: 78,
      atmosphere: 149, shimmer: 152, density: 68, bloom: 129, response: 108, mid: 130, high: 120,
    },
    Dusk: {
      primary: '#ff9c42', secondary: '#7036cb', accent: '#ff5364', background: '#12061c',
      speed: 45, movement: 57, cameraSpeed: 42, height: 73, depth: 115, ripples: 48,
      atmosphere: 80, shimmer: 53, density: 90, bloom: 86, response: 63, high: 76, bass: 86,
    },
  }),
  Galaxy: collection('Galaxy', {
    Emerald: {
      primary: '#14dc93', secondary: '#128fa9', accent: '#bafa58', background: '#020e12',
      speed: 78, rotation: 68, cameraSpeed: 72, movement: 128, response: 93, mid: 142,
      expansion: 112, core: 68, nebula: 162, density: 61, particleLight: 118, bloom: 124,
    },
    Solar: {
      primary: '#ffb22e', secondary: '#e24418', accent: '#ffda63', background: '#140508',
      speed: 128, rotation: 145, movement: 117, response: 118, bass: 125, high: 82,
      expansion: 85, core: 139, nebula: 79, density: 82, particleLight: 114, bloom: 115,
    },
    'Deep Space': {
      primary: '#4168fa', secondary: '#4cb9ff', accent: '#5146cc', background: '#010414',
      speed: 32, rotation: 38, movement: 37, cameraSpeed: 29, response: 45, high: 152,
      expansion: 118, core: 41, nebula: 34, density: 88, particleLight: 143, bloom: 58, brightness: 84,
    },
  }),
  Fluid: collection('Fluid', {
    'Liquid Gold': {
      primary: '#ffbc43', secondary: '#db5010', accent: '#fff0ad', background: '#130806',
      speed: 65, movement: 84, cameraSpeed: 55, turbulence: 70, reflection: 144,
      iridescence: 70, detail: 71, bloom: 125, response: 87, bass: 119, high: 70,
    },
    Mercury: {
      primary: '#7793b3', secondary: '#b9d9eb', accent: '#ffffff', background: '#060a12',
      speed: 43, movement: 58, cameraSpeed: 41, turbulence: 23, reflection: 167,
      iridescence: 29, detail: 22, bloom: 38, response: 61, mid: 88, high: 55,
    },
    Aurora: {
      primary: '#24ff92', secondary: '#9740ff', accent: '#80faff', background: '#03091b',
      speed: 122, movement: 114, cameraSpeed: 80, turbulence: 134, reflection: 68,
      iridescence: 143, detail: 149, bloom: 129, response: 107, mid: 128, high: 119,
    },
  }),
  Tunnel: collection('Tunnel', {
    Cyberdrive: {
      primary: '#00ddfa', secondary: '#9212f3', accent: '#ff0082', background: '#080520',
      speed: 143, movement: 113, curvature: 125, twist: 148, waves: 92, arches: 138,
      trails: 125, density: 69, particleLight: 116, bloom: 92, response: 112, mid: 121,
    },
    Inferno: {
      primary: '#ff4015', secondary: '#b20b18', accent: '#ffad22', background: '#190305',
      speed: 89, movement: 132, curvature: 85, twist: 55, waves: 162, arches: 112,
      trails: 51, density: 88, particleLight: 136, bloom: 144, response: 119, bass: 127, high: 75,
    },
    Hyperspace: {
      primary: '#247dff', secondary: '#6ad8ff', accent: '#edfaff', background: '#010521',
      speed: 188, movement: 57, curvature: 18, twist: 16, waves: 65, arches: 57,
      trails: 175, density: 100, particleLight: 165, bloom: 76, response: 91, high: 142, cameraSpeed: 53,
    },
  }),
  Pulse: collection('Pulse', {
    Crimson: {
      primary: '#a20b30', secondary: '#ff3026', accent: '#ff974c', background: '#120207',
      speed: 129, rotation: 145, movement: 118, response: 117, bass: 116, high: 76,
      expansion: 91, waves: 145, core: 112, filaments: 52, density: 68, particleLight: 136, bloom: 132,
    },
    Crystal: {
      primary: '#2883fd', secondary: '#83fbff', accent: '#e7faff', background: '#020e1e',
      speed: 52, rotation: 49, movement: 54, cameraSpeed: 46, response: 70, high: 142,
      expansion: 112, waves: 52, core: 73, filaments: 31, density: 98, particleLight: 160, bloom: 60,
    },
    Zenith: {
      primary: '#6721ee', secondary: '#ffae27', accent: '#ffce64', background: '#0d0618',
      speed: 86, rotation: 74, movement: 110, cameraSpeed: 81, response: 95, bass: 78, mid: 137,
      expansion: 104, waves: 90, core: 80, filaments: 143, density: 46, particleLight: 85, bloom: 83,
    },
  }),
})

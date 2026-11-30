import { theme } from '../carnival';

const { colors } = theme;

/**
 * The midway map's daytime palette. Tent reds, creams and golds come from the
 * carnival theme; the sky, snow, paths and other scenery shades only the map
 * uses live here.
 */
export const palette = {
  sky: '#f7943a',
  skyHigh: '#9b3f8f',
  cloud: '#bfeafc',
  cloudShade: '#94d8f4',
  haze: '#c9e4f2',

  snow: '#e8f1f8',
  snowDark: '#b9cfe0',
  snowEdge: '#a7bfd3',
  snowLight: '#f7fbff',
  path: '#d8cdb8',
  pathShade: '#c2b59c',
  ice: '#cdeefb',
  iceShine: '#eefaff',
  iceScratch: '#a9dbef',
  hedge: '#3f7a4a',
  hedgeDark: '#2e5f3a',
  hedgeLight: '#55915c',
  pine: '#2f6b3e',
  pineDark: '#214f2d',
  pineLight: '#4a8a55',
  carrot: '#f07c1e',
  carrotShade: '#c95f10',
  shadow: 'rgba(60, 80, 130, 0.24)',

  red: colors.stripeA,
  redShade: '#b8283a',
  cream: colors.stripeB,
  creamShade: '#e3d9c2',
  gold: colors.accent,
  goldShade: '#e0a91c',
  blue: '#2b8ccc',
  blueShade: '#1f6aa0',
  sky2: colors.water,
  pink: '#f59ac0',
  pinkShade: '#e076a4',
  purple: '#c084fc',
  wine: '#8e2346',
  wineShade: '#6b1834',
  wood: colors.wood,
  woodDark: '#6b4429',
  woodLight: '#b7834f',
  board: '#c8955b',
  metal: '#e9e4f2',
  metalShade: '#b9b0cc',
  ink: colors.background,
  opening: '#4a2a28',
  closed: '#a99cc4',
  closedShade: '#8a7daa',
  white: '#ffffff',

  skins: ['#f1c27d', '#c68642', '#8d5524', '#e0ac69', '#ffdbac'],
  hairs: ['#3b2219', '#1b1035', '#a55728', '#e6c35c', '#6b4429'],
  shirts: [colors.water, '#7bd389', '#b48ee0', colors.danger, '#2b8ccc', colors.stripeB],
  pants: ['#2d3a6b', '#3b2a4f', '#5a4a3a'],
  bunting: [colors.stripeA, colors.accent, '#2b8ccc', colors.stripeB],
  balloons: [colors.stripeA, colors.accent, '#2b8ccc', colors.water, '#f59ac0'],
} as const;

// Software shown on the About page. Edit the numbers and wording here.
//   level:   0-100, drives the main bar
//   rating:  word shown next to the bar
//   years:   experience line
//   areas:   the smaller bars underneath (0-100)
//   bg / fg: tile background and letter colours
export const skills = [
  {
    id: 'ps',
    short: 'Ps',
    name: 'Adobe Photoshop',
    bg: '#001e36',
    fg: '#31a8ff',
    level: 85,
    rating: 'Advanced',
    years: '4 years · university projects and client work',
    areas: [
      { name: 'Photo retouching & editing', level: 88 },
      { name: 'Mock-ups & compositing', level: 85 },
      { name: 'Digital illustration', level: 72 },
    ],
  },
  {
    id: 'ai',
    short: 'Ai',
    name: 'Adobe Illustrator',
    bg: '#330000',
    fg: '#ff9a00',
    level: 88,
    rating: 'Advanced',
    years: '4 years · branding, logos and packaging',
    areas: [
      { name: 'Logos & brand marks', level: 90 },
      { name: 'Vector illustration', level: 85 },
      { name: 'Packaging & print layouts', level: 82 },
    ],
  },
  {
    id: 'id',
    short: 'Id',
    name: 'Adobe InDesign',
    bg: '#49021f',
    fg: '#ff3366',
    level: 80,
    rating: 'Proficient',
    years: '3 years · editorial and print design',
    areas: [
      { name: 'Editorial & magazine layout', level: 84 },
      { name: 'Typography & grids', level: 85 },
      { name: 'Print-ready artwork', level: 75 },
    ],
  },
  {
    id: 'pr',
    short: 'Pr',
    name: 'Adobe Premiere Pro',
    bg: '#00005b',
    fg: '#9999ff',
    level: 65,
    rating: 'Intermediate',
    years: '2 years · short films and motion pieces',
    areas: [
      { name: 'Editing & pacing', level: 70 },
      { name: 'Titles & simple motion', level: 64 },
      { name: 'Colour & sound', level: 55 },
    ],
  },
];

// Floor-plan data, meters. x = east along plan (right), z = down the plan (towards terrace).
// Derived from the sales plan: room labels "width / depth" in cm are honoured exactly where given
// (re-checked 29.12.2026: kitchen 631 + bedroom 286 + bedroom 315 + shower 294 + master 315 chain along the north façade).
export const H = 2.95;           // ceiling height
export const EXT = 0.25, INT = 0.12;

// walls: [x1,z1,x2,z2,thickness, kind]  (axis aligned centre lines)
// openings: [wallIndex, from, to, type, sill, head]
// types: win (glass), door (hinged), entry (pivot), steel (mamad), slide (terrace glass), open
export const walls = [
  /*0*/ [-0.125, 1.39, -0.125, 8.38, EXT, 'ext'],   // west façade (dining+living)
  /*1*/ [-0.25, 1.515, 3.2, 1.515, EXT, 'ext'],      // north façade of dining wing
  /*2*/ [3.075, -0.25, 3.075, 1.64, EXT, 'ext'],     // step wall
  /*3*/ [2.95, -0.125, 9.57, -0.125, EXT, 'ext'],    // kitchen north façade
  /*4*/ [9.45, 0.125, 12.61, 0.125, EXT, 'ext'],     // bedroom 1 north façade
  /*5*/ [12.485, -0.75, 12.485, 0.25, EXT, 'ext'],    // façade jog
  /*6*/ [12.36, -0.625, 22.34, -0.625, EXT, 'ext'],  // north façade bedrooms 2 + suite
  /*7*/ [22.215, -0.75, 22.215, 6.54, EXT, 'ext'],   // east façade
  /*8*/ [-0.25, 8.255, 8.23, 8.255, EXT, 'ext'],     // south façade living -> terrace
  /*9*/ [8.105, 6.26, 8.105, 8.38, EXT, 'ext'],      // living east façade (lobby)
  /*10*/[7.98, 6.36, 14.86, 6.36, 0.2, 'ext'],       // entrance wall (lobby)
  /*11*/[9.57, -0.05, 9.57, 3.37, INT, 'int'],       // kitchen | bedroom 1
  /*12*/[12.55, 0.25, 12.55, 3.31, INT, 'int'],       // bedroom 1 | bedroom 2
  /*13*/[15.82, -0.5, 15.82, 3.31, INT, 'int'],      // bedroom 2 | suite
  /*14*/[9.51, 3.31, 22.09, 3.31, INT, 'int'],       // bedrooms row south
  /*15*/[15.82, 1.625, 18.94, 1.625, 0.15, 'int'],      // ensuite shower south
  /*16*/[18.88, -0.5, 18.88, 1.7, INT, 'int'],      // shower | master
  /*17*/[18.93, 3.31, 18.93, 6.25, INT, 'int'],      // bedroom 3 west
  /*18*/[17.21, 6.395, 22.34, 6.395, 0.29, 'ext'],   // bedroom 3 south / mamad north
  /*19*/[17.505, 6.25, 17.505, 9.54, 0.59, 'mamad'],  // mamad west (thick)
  /*20*/[21.25, 6.25, 21.25, 9.54, 0.3, 'mamad'],     // mamad east
  /*21*/[17.21, 9.39, 21.4, 9.39, 0.3, 'mamad'],     // mamad south
  /*22*/[12.98, 4.36, 17.21, 4.36, INT, 'int'],      // wet core north (corridor)
  /*23*/[13.57, 4.36, 13.57, 6.3, 0.1, 'int'],       // closet | powder
  /*24*/[14.8, 4.36, 14.8, 6.3, INT, 'int'],         // powder | bathroom
  /*25*/[14.735, 6.3, 14.735, 9.6, EXT, 'ext'],      // bathroom/service west (lobby)
  /*26*/[17.15, 4.36, 17.15, 9.6, INT, 'int'],       // bathroom/service east
  /*27*/[14.86, 7.47, 17.09, 7.47, INT, 'int'],      // bathroom | service
  /*28*/[14.61, 9.44, 17.21, 9.44, 0.32, 'ext'],     // service south (laundry balcony)
  /*29*/[14.66, 9.6, 14.66, 10.97, 0.1, 'low'],      // laundry west
  /*30*/[14.61, 10.92, 17.5, 10.92, 0.1, 'low'],     // laundry south
  /*31*/[18.45, 9.6, 18.45, 11.5, 0.1, 'low'],       // laundry/boiler east
  /*32*/[17.5, 11.45, 18.5, 11.45, 0.1, 'low'],      // boiler niche south
  /*33*/[17.5, 10.87, 17.5, 11.5, 0.1, 'low'],       // boiler niche west
];

export const openings = [
  [0, 1.75, 2.65, 'win', 0.02, 2.75],
  [0, 3.5, 6.6, 'win', 0.02, 2.75],
  [1, 0.1, 2.55, 'win', 0.02, 2.75],
  [2, 0.25, 1.35, 'win', 0.02, 2.75],
  [3, 3.4, 8.3, 'win', 1.0, 2.6],
  [4, 10.9, 12.1, 'win', 0.45, 2.6],
  [6, 12.8, 15.4, 'win', 0.45, 2.6],
  [6, 17.66, 18.46, 'win', 1.5, 2.4],
  [6, 19.16, 21.06, 'win', 0.45, 2.6],
  [7, 1.8, 2.6, 'win', 0.45, 2.6],
  [7, 4.1, 5.25, 'win', 0.45, 2.6],
  [8, 0.3, 4.2, 'slide', 0, 2.75],
  [10, 9.5, 10.6, 'entry', 0, 2.4],
  [14, 11.6, 12.4, 'door', 0, 2.25],
  [14, 14.82, 15.62, 'door', 0, 2.25],
  [14, 16.8, 17.6, 'door', 0, 2.25],
  [15, 16.81, 17.51, 'door', 0, 2.25],
  [17, 3.45, 4.25, 'door', 0, 2.25],
  [18, 17.95, 18.75, 'steel', 0, 2.1],
  [20, 7.2, 7.9, 'win', 0.9, 2.1],
  [22, 13.82, 14.44, 'door', 0, 2.25],
  [22, 15.68, 16.47, 'door', 0, 2.25],
  [27, 15.7, 16.45, 'door', 0, 2.25],
  [28, 15.5, 16.7, 'win', 0.9, 2.3],
];

// floor zones: [x1,z1,x2,z2, material]
export const floors = [
  [0, 1.64, 7.98, 8.13, 'main'], [3.2, 0, 9.57, 1.64, 'main'], [7.98, 1.64, 9.57, 6.26, 'main'],
  [9.51, 3.31, 13.0, 6.26, 'main'], [9.51, 3.31, 18.87, 4.36, 'main'], [17.21, 4.36, 18.87, 6.25, 'main'],
  [9.63, 0.25, 12.49, 3.25, 'bed'], [12.61, -0.5, 15.76, 3.25, 'bed'],
  [15.88, 1.7, 22.09, 3.25, 'suite'], [18.94, -0.5, 22.09, 1.7, 'suite'],
  [15.88, -0.5, 18.82, 1.55, 'wet'], [18.99, 3.37, 22.09, 6.25, 'bed'], [17.8, 6.54, 21.1, 9.24, 'bed'],
  [13.0, 4.42, 13.52, 6.26, 'main'], [13.62, 4.42, 14.74, 6.26, 'wet'], [14.86, 4.42, 17.09, 7.41, 'wet'],
  [14.86, 7.53, 17.09, 9.28, 'wet'], [14.7, 9.6, 18.4, 10.87, 'out'], [17.55, 10.87, 18.4, 11.4, 'out'],
  [-5.46, 8.38, 5.99, 14.9, 'deck'], [-5.46, 6.9, -0.25, 8.38, 'deck'],
];

// Terrace edge: [x1,z1,x2,z2, kind]  glass | wall
// The part of the terrace bounded by the solid wall (x -0.84 .. 5.99) is covered by the slab above.
export const terraceRoof = [-0.84, 8.38, 5.99, 14.9];
export const terraceEdges = [
  [-5.46, 6.9, -5.46, 14.9, 'glass'],
  [-5.46, 6.9, -0.25, 6.9, 'glass'],
  [-5.46, 14.9, -0.84, 14.9, 'glass'],
  [-0.84, 14.9, 5.99, 14.9, 'wall'],   // solid (black) wall: full height, carries the roof over the covered loggia
  [5.99, 8.38, 5.99, 14.9, 'wall'],
];

// Rooms for labels, tour and the "where am I" HUD. rect(s) + label + plan dimensions.
export const rooms = [
  { id: 'living', name: 'סלון', en: 'Living room', dims: '7.98 × 6.49', area: 51.8, rects: [[0, 4.2, 7.98, 8.13]], label: [4.2, 6.4] },
  { id: 'dining', name: 'פינת אוכל', en: 'Dining', dims: 'כל החלל הציבורי 13.89 × 6.49', area: null, rects: [[0, 1.64, 6.0, 4.2]], label: [2.4, 2.9] },
  { id: 'kitchen', name: 'מטבח', en: 'Kitchen', dims: 'רוחב 6.31', area: 19.8, rects: [[3.2, 0, 9.57, 1.64], [6.0, 1.64, 9.57, 4.2]], label: [6.6, 1.0] },
  { id: 'entry', name: 'כניסה ומבואה', en: 'Entrance hall', dims: '', area: 12.4, rects: [[7.98, 4.2, 13.0, 6.26]], label: [10.1, 5.3] },
  { id: 'corridor', name: 'מסדרון', en: 'Hallway', dims: '', area: 9.5, rects: [[13.0, 3.31, 18.87, 4.36], [17.21, 4.36, 18.87, 6.25], [9.57, 3.31, 13.0, 4.2]], label: [16.4, 3.85] },
  { id: 'bed1', name: 'חדר שינה 1', en: 'Bedroom', dims: '2.86 × 3.00', area: 8.6, rects: [[9.63, 0.25, 12.49, 3.25]], label: [11.06, 1.75] },
  { id: 'bed2', name: 'חדר שינה 2', en: 'Bedroom', dims: '3.15 × 3.75', area: 11.8, rects: [[12.61, -0.5, 15.76, 3.25]], label: [14.18, 1.4] },
  { id: 'shower', name: 'מקלחת הורים', en: 'En-suite', dims: '2.94 × 2.05', area: 6.0, rects: [[15.88, -0.5, 18.82, 1.55]], label: [17.35, 0.5] },
  { id: 'master', name: 'סוויטת הורים', en: 'Master suite', dims: '3.15 × 3.75 · ארונות 6.24', area: 21.6, rects: [[18.94, -0.5, 22.09, 1.7], [15.88, 1.7, 22.09, 3.25]], label: [20.51, 1.0] },
  { id: 'bed3', name: 'חדר שינה 3', en: 'Bedroom', dims: '3.10 × 2.88', area: 8.9, rects: [[18.99, 3.37, 22.09, 6.25]], label: [20.54, 4.8] },
  { id: 'mamad', name: 'ממ״ד / חדר שינה', en: 'Safe room', dims: '3.30 × 2.70', area: 8.9, rects: [[17.8, 6.54, 21.1, 9.24]], label: [19.45, 7.9] },
  { id: 'powder', name: 'שירותי אורחים', en: 'Powder room', dims: '1.12 × 1.76', area: 2.0, rects: [[13.62, 4.42, 14.74, 6.26]], label: [14.2, 5.35] },
  { id: 'bath', name: 'חדר רחצה', en: 'Bathroom', dims: '2.23 × 2.99', area: 6.7, rects: [[14.86, 4.42, 17.09, 7.41]], label: [15.97, 5.9] },
  { id: 'service', name: 'חדר שירות', en: 'Utility', dims: '2.23 × 1.75', area: 3.9, rects: [[14.86, 7.53, 17.09, 9.28]], label: [15.97, 8.4] },
  { id: 'laundry', name: 'מרפסת שירות', en: 'Laundry balcony', dims: '', area: 4.7, rects: [[14.7, 9.6, 18.4, 10.87], [17.55, 10.87, 18.4, 11.4]], label: [16.3, 10.25] },
  { id: 'lobby', name: 'לובי קומתי', en: 'Floor lobby', dims: 'מעליות ומדרגות · שטח משותף', area: null, rects: [[8.23, 6.46, 14.6, 8.4]], label: [11.4, 7.45] },
  { id: 'core', name: 'ליבת הבניין ודירות שכנות', en: 'Building core', dims: 'לא חלק מהדירה', area: null, rects: [[6.05, 8.4, 14.6, 15.15], [14.6, 11.6, 22.3, 15.15]], label: [10.3, 12.0] },
  { id: 'terrace', name: 'מרפסת גג', en: 'Terrace', dims: '', area: 83, rects: [[-5.46, 8.38, 5.99, 14.9], [-5.46, 6.9, -0.25, 8.38]], label: [0.4, 11.6] },
];

export function roomAt(x, z) {
  for (const r of rooms) for (const q of r.rects) if (x >= q[0] && x <= q[2] && z >= q[1] && z <= q[3]) return r;
  return null;
}

// Virtual tour: camera position (eye height added in code), look-at target, room id, dwell seconds.
export const tour = [
  { room: 'entry', p: [11.2, 5.3], t: [5.2, 2.6], say: 'נכנסים: מבואה רחבה שמתחברת ישר לחלל הציבורי' },
  { room: 'kitchen', p: [8.9, 3.3], t: [4.6, 0.6], say: 'מטבח באורך 6.31 מ׳ עם אי מרכזי וחלון סרט לאורך הקיר' },
  { room: 'dining', p: [6.4, 4.6], t: [0.6, 1.9], say: 'פינת אוכל לעשרה סועדים בפינה המזוגגת' },
  { room: 'living', p: [7.2, 4.9], t: [1.6, 7.6], say: 'סלון ברוחב 7.98 מ׳, חלל ציבורי באורך 13.89 מ׳' },
  { room: 'terrace', p: [2.2, 9.4], t: [-3.5, 13.2], say: 'מרפסת גג של 83 מ״ר עם מטבח חוץ ופינת אוכל' },
  { room: 'terrace', p: [-2.6, 13.4], t: [3.2, 7.5], say: 'מבט חזרה אל הדירה דרך הוויטרינה' },
  { room: 'corridor', p: [12.2, 3.85], t: [18.5, 3.85], say: 'מסדרון האגף הפרטי' },
  { room: 'bed1', p: [11.9, 2.9], t: [10.1, 0.6], say: 'חדר שינה 2.86 × 3.00' },
  { room: 'bed2', p: [15.2, 2.9], t: [13.0, 0.0], say: 'חדר שינה 3.15 × 3.75' },
  { room: 'master', view: 'closets', name: 'מעבר ארונות', p: [17.2, 2.7], t: [21.5, 0.6], say: 'סוויטת הורים: קיר ארונות ומעבר באורך 6.24 מ׳' },
  { room: 'master', p: [19.7, 2.85], t: [21.7, 0.1], say: 'חדר השינה 3.15 × 3.75 עם חלון פינתי' },
  { room: 'shower', p: [17.1, 1.25], t: [17.5, -0.3], say: 'חדר רחצה הורים 2.94 × 2.05' },
  { room: 'bed3', p: [19.3, 3.8], t: [21.6, 5.6], say: 'חדר שינה 3.10 × 2.88' },
  { room: 'bath', p: [16.55, 5.05], t: [15.1, 7.2], say: 'חדר רחצה כללי עם אמבטיה, 2.23 × 2.99' },
  { room: 'mamad', p: [18.3, 6.9], t: [20.6, 8.9], say: 'ממ״ד שמשמש גם כחדר שינה, 3.30 × 2.70' },
];

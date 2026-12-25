/**
 * Sample data for the public demo. `frontend/src/data/demoData.ts` holds a copy
 * for when the API cannot be reached: change both.
 */
export type DemoStatus =
  | 'Pending'
  | 'In Transit'
  | 'Delivered'
  | 'Exception'
  | 'At Warehouse';

export const DEMO_USER_ID = '00000000-0000-4000-8000-000000000001';
export const DEMO_USER_EMAIL = 'demo@packtrack.local';

export const DEMO_USERS = [
  { name: 'Demo Admin', email: DEMO_USER_EMAIL, role: 'Admin' as const },
  {
    name: 'Carlos Mendoza',
    email: 'carlos.mendoza@packtrack.io',
    role: 'User' as const,
  },
  {
    name: 'Laura Gómez',
    email: 'laura.gomez@packtrack.io',
    role: 'User' as const,
  },
  {
    name: 'Andrés Silva',
    email: 'andres.silva@packtrack.io',
    role: 'User' as const,
  },
];

export const DEMO_WAREHOUSES = [
  {
    name: 'Central Hub Bogotá',
    location: 'Zona Franca, Bogotá D.C.',
    capacity: 12,
    managerName: 'María Fernanda Ruiz',
  },
  {
    name: 'North Logistics Medellín',
    location: 'Parque Industrial Norte, Medellín',
    capacity: 8,
    managerName: 'Juan Pablo Restrepo',
  },
  {
    name: 'Pacific Port Cali',
    location: 'Corredor Logístico Yumbo, Cali',
    capacity: 6,
    managerName: 'Diana Carolina Ortiz',
  },
  {
    name: 'Caribbean Depot Barranquilla',
    location: 'Vía 40 Zona Portuaria, Barranquilla',
    capacity: 8,
    managerName: 'Esteban Navarro',
  },
];

const P: DemoStatus = 'Pending';
const W: DemoStatus = 'At Warehouse';
const T: DemoStatus = 'In Transit';
const D: DemoStatus = 'Delivered';
const X: DemoStatus = 'Exception';

/** Steps: hours ago, new status, warehouse index, optional note. The last one is where the package is now. */
export type DemoStep = [number, DemoStatus, number, string?];

export const DEMO_PACKAGES: {
  description: string;
  price: number;
  owner: number;
  steps: DemoStep[];
}[] = [
  {
    description: 'Industrial IoT sensor kit, 12 units',
    price: 480,
    owner: 1,
    steps: [
      [96, P, 0],
      [80, W, 0, 'Checked in at bay 2'],
      [5, T, 1, 'On the night truck to Medellín'],
    ],
  },
  {
    description: 'Medical cold-chain thermometers',
    price: 1250.5,
    owner: 2,
    steps: [
      [170, P, 0],
      [150, W, 0],
      [28, T, 1],
      [4, D, 1, 'Signed by the front desk'],
    ],
  },
  {
    description: 'Precision CNC spindles',
    price: 890,
    owner: 3,
    steps: [
      [72, P, 2],
      [51, W, 2, 'Checked in at bay 4'],
    ],
  },
  {
    description: 'Solar inverter control modules',
    price: 640.75,
    owner: 1,
    steps: [[9, P, 3]],
  },
  {
    description: 'Automated barcode scanners, batch B',
    price: 315,
    owner: 2,
    steps: [
      [60, P, 0],
      [29, W, 0],
      [20, X, 0, 'Customs papers missing a signature'],
    ],
  },
  {
    description: 'High-density server rack batteries',
    price: 1540,
    owner: 3,
    steps: [
      [210, P, 0],
      [190, W, 0],
      [160, T, 1],
      [140, D, 1],
    ],
  },
  {
    description: 'Lab centrifuge rotors',
    price: 2210,
    owner: 1,
    steps: [
      [64, P, 1],
      [40, W, 1],
      [7, T, 3, 'Handed to the coastal carrier'],
    ],
  },
  {
    description: 'Organic coffee samples, 40 kg',
    price: 260,
    owner: 2,
    steps: [
      [30, P, 1],
      [22, W, 1],
    ],
  },
  {
    description: 'Fibre optic patch panels',
    price: 730.2,
    owner: 3,
    steps: [
      [49, P, 0],
      [33, W, 0],
    ],
  },
  {
    description: 'Dental chair actuators',
    price: 1120,
    owner: 1,
    steps: [
      [88, P, 2],
      [70, W, 2],
      [11, T, 0],
    ],
  },
  {
    description: 'Water quality test strips',
    price: 94.9,
    owner: 2,
    steps: [[3, P, 1]],
  },
  {
    description: 'Replacement elevator boards',
    price: 1875,
    owner: 3,
    steps: [
      [140, P, 0],
      [118, W, 0],
      [92, T, 2],
      [19, D, 2],
    ],
  },
  {
    description: 'Greenhouse humidity controllers',
    price: 410,
    owner: 1,
    steps: [
      [58, P, 2],
      [36, W, 2],
      [14, X, 2, 'Outer box damaged, waiting for a recount'],
    ],
  },
  {
    description: 'Training tablets for schools',
    price: 3600,
    owner: 0,
    steps: [
      [26, P, 0],
      [16, W, 0],
    ],
  },
  {
    description: 'Ceramic insulators, 60 units',
    price: 540,
    owner: 1,
    steps: [
      [44, P, 0],
      [31, W, 0],
    ],
  },
  {
    description: 'Veterinary ultrasound probes',
    price: 2980,
    owner: 2,
    steps: [
      [29, P, 0],
      [25, W, 0],
    ],
  },
  {
    description: 'Library book returns',
    price: 180,
    owner: 0,
    steps: [
      [21, P, 0],
      [12, W, 0],
    ],
  },
  {
    description: 'Hydroponic nutrient tanks',
    price: 365.5,
    owner: 3,
    steps: [[6, P, 0]],
  },
  {
    description: 'Bicycle hub motors',
    price: 1320,
    owner: 1,
    steps: [
      [42, P, 1],
      [27, W, 1],
    ],
  },
  {
    description: 'Theatre lighting dimmers',
    price: 1475,
    owner: 3,
    steps: [
      [34, P, 1],
      [15, W, 1],
    ],
  },
  {
    description: 'Marine rope, 200 m',
    price: 410.8,
    owner: 2,
    steps: [
      [47, P, 2],
      [32, W, 2],
    ],
  },
  {
    description: 'Portable water pumps',
    price: 990,
    owner: 0,
    steps: [
      [28, P, 2],
      [18, W, 2],
    ],
  },
  {
    description: 'School microscopes',
    price: 1650,
    owner: 1,
    steps: [[8, P, 2]],
  },
  {
    description: 'Harbour radio sets',
    price: 2240,
    owner: 3,
    steps: [
      [39, P, 3],
      [23, W, 3],
    ],
  },
];

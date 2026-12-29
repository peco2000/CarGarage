// The places on the car: where the camera stands when a step has no view of its own, and the light. App units: 1 = 10 cm, [to the car's left, up, forward], from the middle of the front axle, on the ground.
export const areas = {
  car: { name: 'Car', view: { from: [39.3, 29.5, 36], at: [0, 5.8, -15.6], wide: true }, light: { at: [0, 5.8, -15.6], turn: 0, reach: 24.6 } },
  bay: { name: 'Engine bay', view: { from: [0, 22.6, 13], at: [0, 6.5, 0], wide: true }, light: { at: [0, 6.5, 0], turn: 0, reach: 9 } },
  cabin: { name: 'Interior', view: { from: [1.2, 13.8, -25.4], at: [0, 7.3, -11.6], wide: true }, light: { at: [0, 7.3, -11.6], turn: 180, reach: 9 } },
  trunk: { name: 'Trunk', view: { from: [0, 20.6, -46.1], at: [0, 6.5, -34.1], wide: true }, light: { at: [0, 6.5, -34.1], turn: 180, reach: 9 } },
};
// key: { name, area, model }. `base` has to be there: parts without a `file` are in it. `shell: true` marks the body around the car, which Hide body takes off.
export const files = {
  base: { name: 'car', area: 'bay', model: 'model/base.glb.txt' },
  body: { name: 'Exterior schematic', area: 'car', model: 'model/body.glb.txt', shell: true },
  cabin: { name: 'Interior esquemático', area: 'cabin', model: 'model/cabin.glb.txt' },
  running: { name: 'Tren rodante esquemático', area: 'car', model: 'model/running.glb.txt' },
};
// what loads first
export const first = ['base', 'body', 'cabin', 'running'];

import { floors, grand, mapLevel } from '../model/plan.js';
import { EYE_HEIGHT, onGrand } from './walking.js';

const [groundFloor, firstFloor, secondFloor, roof] = floors;

export function mapFloor({ flight, level, y, z }) {
  if (!flight) return mapLevel(level);
  // The straight flight changes plan at the edge of the opening in the deck.
  if (flight.r === grand) return z >= grand.cut ? grand.end : grand.h;
  const { h, end } = flight.r;
  return y - EYE_HEIGHT < (end + h) / 2 ? h : end;
}

function groundsRoom(x, z) {
  if (x < -22.51 && z > 48 && z < 72.6) return 'West hall';
  if (z < 16.18 && x < -5.4) return 'West entrance';
  if (z < 32.6) return 'The motte';
  if (z < 55) return 'The great tower';
  if (z > 87) return 'South gate';
  return 'The bailey';
}

function groundFloorRoom(x, z) {
  if (z > 12.35) return x > -1 ? 'Porter’s lodge' : 'West entrance';
  if (x < -12 && z > 0 && z < 1.31) return 'Cellar stair';
  if (x < -4.1) {
    if (z > 2.53) return 'Accounting room';
    return z > -1.18 ? 'Beer cellar' : 'Food and fuel';
  }
  if (x > 2.58) return z > 2.1 ? 'East storeroom' : 'Wine cellars';
  if (z < -2.43) return 'North store';
  if (z > 8.51 && Math.abs(x - grand.cx) < 0.95) return 'South stair';
  return 'Entrance hall';
}

function firstFloorRoom(x, z) {
  if (z > 10.49) return x > -2.49 && z < 12.14 ? 'South spiral' : 'The lobby';
  if (x < -4.17) {
    if (z > 5.77 || (x < -9.54 && z > 1.78)) return 'Buttery and pantry';
    return 'Kitchens';
  }
  if (z < -8.66) return z < -10.4 ? 'Parlour' : 'Parlour stair';
  if (z < -2.77) return 'Great chamber';
  if (x > 1.86 && z < 2) return x < 4.55 && z > 0.45 ? 'Chapel stair' : 'Chapel';
  if (z < 3.86 && Math.abs(x) < 2.4) return 'Lightwell';
  return 'Great hall';
}

export function currentRoom(state, aerialName) {
  const { x, z, level } = state;
  if (level === 100) return aerialName;
  if (onGrand(state)) return 'South stair';
  if (level === roof) return 'Tower roof';
  if (level === secondFloor) {
    if (z < -9.05) return 'Bedchamber';
    if (z < -2.36 && x > -2) return 'Withdrawing chamber';
    return 'Upper chambers';
  }
  if (level === firstFloor) return firstFloorRoom(x, z);
  if (level === groundFloor) return groundFloorRoom(x, z);
  return groundsRoom(x, z);
}

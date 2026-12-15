import { currentRoom, mapFloor } from './locations.js';
import { nearDoor, ride, startRide } from './stairs.js';
import { canStand, EYE_HEIGHT, onGrand, walk } from './walking.js';

/**
 * One walker per tour. The renderer can read the same state object each frame
 * and the input controller can update yaw and pitch between strides.
 *
 * Position y is eye height. Level is the occupied floor in metres, with 0 for
 * the grounds and 100 for aerial stops. During a guided stair ride, level remains
 * at the departure floor while floor() tracks the map as the visitor climbs.
 */
export function createNavigation({ blocks, groundAt }) {
  const state = { x: 0, y: EYE_HEIGHT, z: 60, yaw: 0, pitch: 0, level: 0, flight: null };
  let aerialName;

  function teleport({ name, x, z, yaw = 0, pitch = 0, level, height }) {
    const surface = height ?? (level === 0 ? groundAt(x, z) : level);
    aerialName = name;
    Object.assign(state, { x, y: surface + EYE_HEIGHT, z, yaw, pitch, level, flight: null });
  }

  return {
    state,
    teleport,
    move: (x, z) => walk(state, x, z, blocks, groundAt),
    canStand: (x, z, height) => canStand(blocks, x, z, height),
    room: () => currentRoom(state, aerialName),
    floor: () => mapFloor(state),
    nearDoor: (up) => nearDoor(state, up),
    startRide: (up) => startRide(state, up),
    ride: (seconds) => ride(state, seconds),
    onGrand: () => onGrand(state),
  };
}

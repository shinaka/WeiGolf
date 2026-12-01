// Background worker: finds the next winnable (Modern) deal while the current
// game is being played, so New Game never has to wait for the solver.
import { dealWinnable } from './solver.js';

self.onmessage = () => self.postMessage(dealWinnable());

import { hex } from '../look/palette';
import { createBroadleaf } from './index';
import { lineup } from './lineup';

const tints = [hex.leafYellow, hex.leafOrange, hex.leafRed, hex.leafOrange];
export const preview = () => lineup(createBroadleaf(), 6.5, (i) => tints[i % tints.length]);

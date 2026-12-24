import { createBoulders, createBroadleaf, createPines, frosted } from './index';
import { lineup } from './lineup';

export const preview = () => lineup(frosted([...createPines(), createBroadleaf()[3], ...createBoulders().slice(2, 4)]), 6);

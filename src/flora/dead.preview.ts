import { createDeadTrees } from './index';
import { lineup } from './lineup';

export const preview = () => lineup(createDeadTrees(), 5);

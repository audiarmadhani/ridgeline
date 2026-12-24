import { createStumps } from './index';
import { lineup } from './lineup';

export const preview = () => lineup(createStumps(), 2);

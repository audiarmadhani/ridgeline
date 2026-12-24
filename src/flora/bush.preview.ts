import { createBushes } from './index';
import { lineup } from './lineup';

export const preview = () => lineup(createBushes(), 3);

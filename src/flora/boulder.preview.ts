import { createBoulders } from './index';
import { lineup } from './lineup';

export const preview = () => lineup(createBoulders(), 3);

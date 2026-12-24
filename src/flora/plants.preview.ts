import { createPlants } from './index';
import { lineup } from './lineup';

export const preview = () => lineup(createPlants(), 1.3);

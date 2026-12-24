import { createPines } from './index';
import { lineup } from './lineup';

export const preview = () => lineup(createPines(), 7);

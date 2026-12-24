import { createLarches } from './index';
import { lineup } from './lineup';

export const preview = () => lineup(createLarches(), 7);

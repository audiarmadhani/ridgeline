import { show } from './build';
import { createCabin } from './cabin';

/** night=1, ghost=1 marks the collision circles. */
export const preview = () => show(createCabin().root);

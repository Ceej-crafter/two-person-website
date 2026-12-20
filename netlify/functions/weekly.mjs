import operations from '../../order-operations.cjs';
import { createStore } from '../../netlify-store.mjs';

export default async function weekly() {
  await operations.materializeSchedules(createStore());
}

export const config = { schedule: '0 7,8 * * *' };

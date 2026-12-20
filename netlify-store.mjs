import { getStore } from '@netlify/blobs';

function blobStore(name) {
  return getStore({ name, consistency: 'strong' });
}

async function list(store) {
  const records = [];
  for await (const page of store.list({ paginate: true })) {
    records.push(...(await Promise.all(page.blobs.map(({ key }) => store.get(key, { type: 'json' })))).filter(Boolean));
  }
  return records;
}

async function update(store, id, change) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const record = await store.getWithMetadata(id, { type: 'json' });
    if (!record || record.data.deleted) return null;
    if (!record.etag) throw new Error('Could not read the current record version.');
    change(record.data);
    const result = await store.setJSON(id, record.data, { onlyIfMatch: record.etag });
    if (result.modified) return record.data;
  }
  throw new Error('This record changed. Please try again.');
}

export function createStore() {
  const days = blobStore('grauer-days');
  const settings = blobStore('grauer-settings');
  return {
    getDay: date => days.get(date, { type: 'json' }),
    saveDay: day => days.setJSON(day.date, day),
    getFeatures: () => settings.get('features', { type: 'json' }),
    saveFeatures: features => settings.setJSON('features', features),
    forMode(demo) {
      const orders = blobStore(demo ? 'grauer-demo-orders' : 'grauer-orders');
      const schedules = blobStore(demo ? 'grauer-demo-schedules' : 'grauer-schedules');
      return {
        saveOrder: order => orders.setJSON(order.id, order),
        async saveOrderIfNew(order) {
          return (await orders.setJSON(order.id, order, { onlyIfNew: true })).modified;
        },
        updateOrder: (id, change) => update(orders, id, change),
        async listOrders() {
          return (await list(orders)).filter(order => !order.deleted).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        },
        getSchedule: id => schedules.get(id, { type: 'json' }),
        saveSchedule: schedule => schedules.setJSON(schedule.id, schedule),
        updateSchedule: (id, change) => update(schedules, id, change),
        async deleteSchedule(id) {
          if (!await schedules.get(id, { type: 'json' })) return false;
          await schedules.delete(id);
          return true;
        },
        async listSchedules() {
          return (await list(schedules)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        },
      };
    },
  };
}

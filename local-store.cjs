const fs = require('node:fs');
const path = require('node:path');

function createLocalStore(directory) {
  fs.mkdirSync(directory, { recursive: true });
  const ordersFile = path.join(directory, 'orders.json');
  const daysFile = path.join(directory, 'days.json');
  const operationsFile = path.join(directory, 'operations.json');
  const read = (file, fallback) => fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : fallback;
  const write = (file, data) => {
    const temporary = file + '.tmp';
    fs.writeFileSync(temporary, JSON.stringify(data, null, 2));
    fs.renameSync(temporary, file);
  };
  const operations = () => read(operationsFile, {});
  const changeOperations = change => {
    const data = operations();
    const result = change(data);
    write(operationsFile, data);
    return result;
  };
  return {
    getDay: date => read(daysFile, {})[date] || null,
    saveDay: day => {
      const days = read(daysFile, {});
      days[day.date] = day;
      write(daysFile, days);
    },
    getFeatures: () => operations().features || null,
    saveFeatures: features => changeOperations(data => { data.features = features; }),
    forMode(demo) {
      const orders = () => demo ? operations().demoOrders || [] : read(ordersFile, []);
      const saveOrders = items => demo
        ? changeOperations(data => { data.demoOrders = items; })
        : write(ordersFile, items);
      const scheduleKey = demo ? 'demoSchedules' : 'schedules';
      return {
        saveOrder(order) {
          const items = orders();
          items.unshift(order);
          saveOrders(items);
        },
        saveOrderIfNew(order) {
          const items = orders();
          if (items.some(item => item.id === order.id)) return false;
          items.unshift(order);
          saveOrders(items);
          return true;
        },
        updateOrder(id, change) {
          const items = orders();
          const item = items.find(order => order.id === id && !order.deleted);
          if (!item) return null;
          change(item);
          saveOrders(items);
          return item;
        },
        listOrders: () => orders().filter(order => !order.deleted).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        getSchedule: id => (operations()[scheduleKey] || []).find(item => item.id === id) || null,
        saveSchedule: schedule => changeOperations(data => {
          (data[scheduleKey] ||= []).push(schedule);
        }),
        updateSchedule: (id, change) => changeOperations(data => {
          const item = (data[scheduleKey] || []).find(schedule => schedule.id === id);
          if (!item) return null;
          change(item);
          return item;
        }),
        deleteSchedule: id => changeOperations(data => {
          const items = data[scheduleKey] || [];
          const index = items.findIndex(item => item.id === id);
          if (index < 0) return false;
          items.splice(index, 1);
          return true;
        }),
        listSchedules: () => operations()[scheduleKey] || [],
      };
    },
  };
}

module.exports = { createLocalStore };

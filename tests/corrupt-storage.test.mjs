import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function createElement(id) {
  const handlers = new Map();
  return {
    id,
    value: '',
    textContent: '',
    hidden: false,
    disabled: false,
    files: [],
    style: {},
    classList: {
      add() {},
      remove() {}
    },
    addEventListener(type, handler) {
      handlers.set(type, handler);
    },
    dispatch(type, event = {}) {
      const handler = handlers.get(type);
      if (!handler) {
        throw new Error(`No ${type} handler registered for ${id}`);
      }
      return handler(event);
    },
    removeAttribute(name) {
      delete this[name];
    },
    setAttribute(name, value) {
      this[name] = value;
    },
    showModal() {},
    close() {},
    get offsetWidth() {
      return 1;
    }
  };
}

function createStorage(seed = {}) {
  const data = new Map(Object.entries(seed));
  return {
    getItem(key) {
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      data.set(key, String(value));
    },
    removeItem(key) {
      data.delete(key);
    }
  };
}

async function loadInlineApp(seed) {
  const html = readFileSync('index.html', 'utf8');
  const script = html.match(/<script>\s*([\s\S]*?)\s*<\/script>\s*<\/body>/)?.[1];
  assert.ok(script, 'inline app script should be present');

  const elements = new Map();
  const document = {
    body: { style: {} },
    getElementById(id) {
      if (!elements.has(id)) {
        elements.set(id, createElement(id));
      }
      return elements.get(id);
    },
    addEventListener() {}
  };

  const context = {
    console,
    document,
    window: {
      location: { host: 'example.test', pathname: '/' }
    },
    localStorage: createStorage(seed),
    alert(message) {
      throw new Error(`Unexpected alert: ${message}`);
    },
    setTimeout(callback) {
      callback();
    }
  };

  vm.createContext(context);
  vm.runInContext(script, context, { filename: 'index-inline-app.js' });
  await Promise.resolve();
  await Promise.resolve();

  return { elements, storage: context.localStorage };
}

const { elements, storage } = await loadInlineApp({
  onlyYouSession: JSON.stringify({ me: 'hardik', ts: Date.now() }),
  localImages_ananya: JSON.stringify(['data:image/png;base64,photo']),
  localImages_hardik: JSON.stringify(['data:image/png;base64,my-photo']),
  likes_hardik: '{broken-json'
});

assert.doesNotThrow(() => elements.get('like-btn').dispatch('click'));
assert.equal(
  storage.getItem('likes_hardik'),
  JSON.stringify(['data:image/png;base64,photo']),
  'liking should recover from malformed stored likes'
);

import { registerWidgetsFromModules } from './widgetRegistry.js';

const discovered = import.meta.glob('./*/index.jsx', { eager: true });
registerWidgetsFromModules(discovered);

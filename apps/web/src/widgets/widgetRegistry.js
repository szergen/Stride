export function createWidgetRegistry() {
  const map = new Map();

  return {
    register(def) {
      if (!def || typeof def.type !== 'string' || !def.type.trim() || typeof def.Component !== 'function') {
        throw new Error('Expected a valid widget definition with non-empty "type" and "Component" function.');
      }
      const key = def.type.trim();
      map.set(key, {
        type: key,
        label: def.label || key,
        category: def.category || 'general',
        description: def.description || '',
        demoTitle: def.demoTitle || def.label || key,
        demoProps: def.demoProps || null,
        propsSchema: def.propsSchema || null,
        Component: def.Component
      });
    },
    get(type) {
      if (typeof type !== 'string') return null;
      return map.get(type.trim()) || null;
    },
    list() {
      return Array.from(map.values());
    }
  };
}

export const defaultWidgetRegistry = createWidgetRegistry();

export function registerWidget(def) {
  defaultWidgetRegistry.register(def);
}

export function getWidget(type) {
  return defaultWidgetRegistry.get(type);
}

export function listWidgets() {
  return defaultWidgetRegistry.list();
}

export function resolveWidgetConfig(config, registry = defaultWidgetRegistry) {
  if (!config || typeof config !== 'object' || typeof config.widgetType !== 'string' || !config.widgetType.trim()) {
    return {
      mode: 'unknown',
      widgetType: config?.widgetType ? String(config.widgetType) : 'unspecified',
      reason: 'Widget configuration is missing a valid widgetType.'
    };
  }

  const widgetType = config.widgetType.trim();
  const widget = registry.get(widgetType);

  if (!widget) {
    return {
      mode: 'unknown',
      widgetType,
      reason: `Widget type "${widgetType}" is not registered in this workspace.`
    };
  }

  if (widget.propsSchema && typeof widget.propsSchema.safeParse === 'function') {
    const parsed = widget.propsSchema.safeParse(config.props ?? {});
    if (!parsed.success) {
      return {
        mode: 'invalid_props',
        widgetType,
        widget,
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message
        })),
        reason: `Properties for "${widget.label}" did not match the expected format.`
      };
    }
    return {
      mode: 'render',
      widgetType,
      widget,
      props: parsed.data
    };
  }

  return {
    mode: 'render',
    widgetType,
    widget,
    props: config.props ?? {}
  };
}

export function buildWidgetDemoConfig(widget) {
  if (!widget || typeof widget.type !== 'string') return null;
  return {
    id: `demo-${widget.type}`,
    widgetType: widget.type,
    title: widget.demoTitle || widget.label || widget.type,
    props: widget.demoProps || {}
  };
}

export function registerWidgetsFromModules(modulesMap, registry = defaultWidgetRegistry) {
  const registered = [];
  for (const mod of Object.values(modulesMap || {})) {
    const def = mod?.default || mod?.widget;
    if (def && typeof def.type === 'string' && def.type.trim() && typeof def.Component === 'function') {
      registry.register(def);
      registered.push(def.type.trim());
    }
  }
  return registered;
}

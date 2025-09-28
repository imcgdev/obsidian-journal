# DataCore Component Development

This project is configured to develop React components for the Obsidian DataCore plugin, which runs in a Preact environment.

## How it works

The project uses a custom Vite plugin (`vite-datacore-plugin.ts`) to transform standard React components into the format expected by DataCore with raw JSX syntax compatible with Preact.

### Component Format

Write components normally in TypeScript/TSX:

```tsx
const Test = () => {
  return <div>Hello, DataCore!</div>;
};

export { Test };
```

### Build Output

The build process transforms components to the DataCore format:

**Simple components:**

```javascript
return (Test = () => h('div', null, 'Hello, DataCore!'));
```

**Complex components:**

```javascript
return (ComplexTest = () => {
  const message = 'Hello from DataCore!',
    items = ['Item 1', 'Item 2', 'Item 3'];
  return h(
    'div',
    null,
    h('h1', null, message),
    h(
      'ul',
      null,
      items.map((item, index) => h('li', { key: index }, item)),
    ),
    h('button', { onClick: () => alert('Clicked!') }, 'Click me'),
  );
});
```

Both formats work perfectly in DataCore's Preact environment, where `h` is available as the JSX pragma.

### Usage in DataCore

1. Build your components: `npm run build`
2. Copy the content from `dist/components/YourComponent.js`
3. Paste directly into a DataCore code block in Obsidian:

```datacorejsx
return Test = () => <div>Hello, DataCore!</div>;
```

## Development Workflow

1. Create components in `lib/components/`
2. Export them from `lib/main.ts` (optional, for development)
3. Run `npm run build`
4. Use the generated files from `dist/components/` in DataCore

## Key Features

- **Preact Compatible**: JSX is preserved in output for Preact environment
- **No React Dependencies**: Components work without React imports in DataCore
- **Clean Output**: Only the essential component code is included
- **TypeScript Support**: Full TypeScript development experience

## Key Files

- `lib/components/` - Your React components
- `vite-datacore-plugin.ts` - Custom plugin for DataCore format transformation
- `vite.config.ts` - Build configuration with Preact JSX settings
- `tsconfig.lib.json` - TypeScript configuration for library build
- `lib/jsx.d.ts` - JSX type definitions for development

## Notes

- Components are built to output raw JSX (compatible with Preact in DataCore)
- The build removes imports and exports, creating standalone executable code
- Each component becomes a separate file in `dist/components/`
- JSX is transformed using Preact's `h` function internally but output as JSX

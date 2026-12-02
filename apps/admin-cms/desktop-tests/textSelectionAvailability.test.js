const fs = require('fs');
const path = require('path');

const readProjectFile = (relativePath) =>
  fs.readFileSync(path.resolve(__dirname, '..', relativePath), 'utf8');

describe('text selection and copy support', () => {
  test('does not disable selection for normal page, table, button, or tab content', () => {
    const indexCss = readProjectFile('src/styles/index.css');
    const tablesCss = readProjectFile('src/styles/components/tables.css');
    const buttonsCss = readProjectFile('src/styles/components/buttons.css');
    const tabBarCss = readProjectFile('src/components/Layout/TabBar/TabBar.css');

    expect(indexCss).not.toMatch(/body\s*\{[^}]*user-select:\s*none/i);
    expect(tablesCss).not.toMatch(/\.table-sortable th\s*\{[^}]*user-select:\s*none/i);
    expect(buttonsCss).not.toMatch(/\.btn\s*\{[^}]*user-select:\s*none/i);
    expect(tabBarCss).not.toMatch(/\.tab-item-title\s*\{[^}]*user-select:\s*none/i);
  });

  test('provides an Electron context menu for selection and editable targets', () => {
    const electronJs = readProjectFile('public/electron.js');

    expect(electronJs).toMatch(/webContents\.on\(["']context-menu["']/);
    expect(electronJs).toMatch(/role:\s*["']copy["']/);
    expect(electronJs).toMatch(/role:\s*["']cut["']/);
    expect(electronJs).toMatch(/role:\s*["']paste["']/);
  });
});


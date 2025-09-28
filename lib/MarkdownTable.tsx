import type { GroupElement, TableViewProps } from '@blacksmithgu/datacore';
import { Component, MarkdownRenderer } from 'obsidian';

const MarkdownTable = <T,>(props: TableViewProps<T>) => {
  const headerRow = `| ${props.columns.map((col) => col.title).join(' | ')} |`;
  const separatorRow = `| ${props.columns.map(() => '---').join(' | ')} |`;

  const isGrouping = (row: T | GroupElement<T>): row is GroupElement<T> => {
    return typeof row === 'object' && row !== null && 'rows' in row;
  };

  const dataRows = props.rows
    .map((row) => {
      const cells = props.columns.map((col) => {
        if (isGrouping(row)) {
          return false;
        }
        const value = col.value(row);
        return String(value).replace(/\|/g, '\\|'); // Escape pipe characters
      });
      return `| ${cells.join(' | ')} |`;
    })
    .join('\n');

  const component = new Component();
  const renderDiv = createDiv();

  MarkdownRenderer.render(
    app,
    `${headerRow}\n${separatorRow}\n${dataRows}`,
    renderDiv,
    '',
    component,
  );

  const html = renderDiv.innerHTML;
  component.unload();

  return html;
};
export { MarkdownTable };

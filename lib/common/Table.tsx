export type ColumnProps<T> = {
  id: string;
  title: string;
  value: (row: T) => React.ReactNode;
  width: string;
  center?: boolean;
  headerStyle?: React.CSSProperties;
  headerTextStyle?: React.CSSProperties;
  cellStyle?: React.CSSProperties;
};

interface TableItem {
  $id: string;
}

export const Table = <T extends TableItem>(props: {
  columns: Array<ColumnProps<T>>;
  rows: T[];
  hovered: string | null;
  onClick?: (clicked: T) => void;
  onHoverChange?: (hovered: T | null) => void;
  disableRowClick?: boolean;
}) => {
  const { columns, rows, onClick, onHoverChange, disableRowClick } = props;

  const onMouseOver = (row: T) => onHoverChange?.(row);
  const onMouseLeave = () => onHoverChange?.(null);

  const gridTemplateColumns = columns
    .map((col) => (col.id === 'text' ? '1fr' : col.width))
    .join(' ');

  return (
    <>
      <div style={STYLES.headerRow(gridTemplateColumns)}>
        {columns.map((col) => (
          <div
            key={col.id}
            style={{ ...STYLES.headerCell(col), ...col.headerStyle }}
          >
            <span style={col.headerTextStyle}>{col.title}</span>
          </div>
        ))}
      </div>
      {rows.map((row) => (
        <div
          key={row.$id}
          onMouseOver={() => onMouseOver(row)}
          onMouseLeave={onMouseLeave}
          style={STYLES.row(
            gridTemplateColumns,
            row.$id === props.hovered ? 'gray' : '',
            disableRowClick,
          )}
          onClick={() => onClick?.(row)}
        >
          {columns.map((col) => (
            <div key={col.id} style={{ ...STYLES.cell(col), ...col.cellStyle }}>
              {col.value(row)}
            </div>
          ))}
        </div>
      ))}
    </>
  );
};

const STYLES = {
  headerRow: (gridTemplateColumns: string) => ({
    display: 'grid' as const,
    gridTemplateColumns,
  }),
  headerCell: <T,>(col: ColumnProps<T>) => ({
    display: 'flex' as const,
    alignItems: 'center' as const,
    justifyContent: col.center ? ('center' as const) : undefined,
    fontWeight: 'bold' as const,
    padding: '0.2rem',
    borderBottom: '.1rem solid darkgray',
    minWidth: 0, // Allow grid items to shrink below content size
  }),
  row: (
    gridTemplateColumns: string,
    background: string,
    disableRowClick?: boolean,
  ) => ({
    cursor: disableRowClick ? ('default' as const) : ('pointer' as const),
    display: 'grid' as const,
    gridTemplateColumns,
    background,
  }),
  cell: <T,>(col: ColumnProps<T>) => ({
    display: 'flex' as const,
    flexWrap: 'wrap' as const,
    alignItems: 'center' as const,
    wordBreak: 'break-all' as const,
    justifyContent: col.center ? ('center' as const) : undefined,
    minHeight: '1rem',
    padding: '.3rem',
    borderBottom: '.1rem solid darkgray',
    minWidth: 0, // Allow grid items to shrink below content size
  }),
};

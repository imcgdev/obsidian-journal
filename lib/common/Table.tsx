export type ColumnProps<T> = {
  id: string;
  title: string;
  value: (row: T) => React.ReactNode;
  width: string;
  center?: boolean;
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
}) => {
  const { columns, rows, onClick, onHoverChange } = props;

  const onMouseOver = (row: T) => onHoverChange?.(row);
  const onMouseLeave = () => onHoverChange?.(null);

  return (
    <>
      <div style={STYLES.headerRow}>
        {columns.map((col) => (
          <div style={STYLES.headerCell(col)}>{col.title}</div>
        ))}
      </div>
      {rows.map((row) => (
        <div
          onMouseOver={() => onMouseOver(row)}
          onMouseLeave={onMouseLeave}
          style={STYLES.row(row.$id === props.hovered ? 'gray' : '')}
          onClick={() => onClick?.(row)}
        >
          {columns.map((col) => (
            <div style={STYLES.cell(col)}>{col.value(row)}</div>
          ))}
        </div>
      ))}
    </>
  );
};

const STYLES = {
  headerRow: { display: 'flex' },
  headerCell: <T,>(col: ColumnProps<T>) => ({
    display: 'flex',
    alignItems: 'center',
    justifyContent: col.center ? 'center' : undefined,
    flexBasis: col.width ?? '5rem',
    flexShrink: col.id === 'text' ? 1 : 0,
    flexGrow: col.id === 'text' ? 1 : 0,
    fontWeight: 'bold',
    padding: '0.2rem',
  }),
  row: (background: string) => ({
    cursor: 'pointer',
    display: 'flex',
    background,
    borderBottom: '.1rem solid darkgray',
  }),
  cell: <T,>(col: ColumnProps<T>) => ({
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    wordBreak: 'break-all',
    justifyContent: col.center ? 'center' : undefined,
    minHeight: '3rem',
    flexBasis: col.width,
    flexShrink: col.id === 'text' ? 1 : 0,
    flexGrow: col.id === 'text' ? 1 : 0,
    padding: '.5rem',
  }),
};

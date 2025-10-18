export const Table = <T,>(props: {
  columns: Array<{
    id: string;
    title: string;
    value: (row: T) => React.ReactNode;
    width?: string;
  }>;
  rows: T[];
}) => {
  const { columns, rows } = props;

  return (
    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
      {/* <thead>
        <tr>
          {columns.map((col) => (
            <th
              key={col.id}
              style={{
                borderBottom: '1px solid #ddd',
                textAlign: 'left',
                padding: '8px',
              }}
            >
              {col.title}
            </th>
          ))}
        </tr>
      </thead> */}
      <tbody>
        {rows.map((row, rowIndex) => (
          <tr key={rowIndex}>
            {columns.map((col) => (
              <td
                key={col.id}
                style={{ padding: '8px', borderBottom: '1px solid #ddd' }}
              >
                {col.value(row)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
};

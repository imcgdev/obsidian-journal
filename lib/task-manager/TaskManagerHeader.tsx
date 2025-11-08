import type { Dispatch, StateUpdater } from 'preact/hooks';

export const TaskManagerHeader = (props: {
  edit: {
    enabled: boolean;
    setEnabled: Dispatch<StateUpdater<boolean>>;
  };
  search: {
    value: string;
    setValue: Dispatch<StateUpdater<string>>;
  };
}) => (
  <div
    style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: '1rem',
      position: 'sticky',
      left: 0,
      right: 0,
      background: 'var(--background-secondary)',
      zIndex: 10,
      padding: '1rem',
      borderBottom: '1px solid var(--border-color)',
    }}
  >
    <input
      type="text"
      placeholder="Search tasks..."
      style={{ flexGrow: 1, padding: '1.5rem' }}
      value={props.search.value}
      onChange={(e) => props.search.setValue(e.currentTarget.value)}
    />
    <div style={{ display: 'flex', justifyContent: 'end', gap: '1rem' }}>
      <button
        onClick={() => props.edit.setEnabled((prev) => !prev)}
        style={{
          cursor: 'pointer',
          background: props.edit.enabled ? 'green' : undefined,
          padding: '1.5rem',
          borderRadius: '.2rem',
          fontWeight: 'bold',
        }}
      >
        Edit
      </button>
      <div
        style={{
          padding: '1.5rem',
          background: 'red',
          borderRadius: '.2rem',
        }}
      >
        {' '}
      </div>
    </div>
  </div>
);

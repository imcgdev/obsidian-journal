import type { Dispatch, StateUpdater } from 'preact/hooks';
import type { TaskItem } from '../common/rankable';
import externalLinkIcon from './external-link-svgrepo-com.svg';

export const TaskManagerHeader = (props: {
  edit: {
    enabled: boolean;
    setEnabled: Dispatch<StateUpdater<boolean>>;
    onCommit?: () => void;
  };
  search: {
    value: string;
    setValue: Dispatch<StateUpdater<string>>;
  };
  tasks: TaskItem[];
  tasksPageLink?: boolean;
  onAdd?: () => void;
}) => {
  const [suggestions, setSuggestions] = dc.useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = dc.useState(false);
  const [matchStart, setMatchStart] = dc.useState<number | null>(null);
  const inputRef = dc.useRef<HTMLInputElement>(null);

  const allTags = dc.useMemo((): string[] => {
    const tagsSet = new Set<string>();
    props.tasks.forEach((t) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const tags = (t as any).$tags;
      if (tags && Array.isArray(tags)) {
        tags.forEach((tag: string) => tagsSet.add(tag));
      }
    });
    return Array.from(tagsSet).sort();
  }, [props.tasks]);

  const updateSuggestions = (text: string, cursor: number) => {
    let start = cursor;
    while (start > 0 && text[start - 1] !== ' ' && text[start - 1] !== '#') {
      start--;
    }

    if (start > 0 && text[start - 1] === '#') {
      const prefix = text.substring(start, cursor);
      const matches = allTags.filter((t: string) =>
        t.toLowerCase().startsWith(prefix.toLowerCase()),
      );
      setSuggestions(matches);
      setShowSuggestions(matches.length > 0);
      setMatchStart(start);
    } else {
      setShowSuggestions(false);
      setMatchStart(null);
    }
  };

  const handleInput = (e: { currentTarget: HTMLInputElement }) => {
    const val = e.currentTarget.value;
    props.search.setValue(val);
    updateSuggestions(val, e.currentTarget.selectionStart || 0);
  };

  const handleSelect = (e: { currentTarget: HTMLInputElement }) => {
    updateSuggestions(
      e.currentTarget.value,
      e.currentTarget.selectionStart || 0,
    );
  };

  const insertTag = (tag: string) => {
    console.log('Inserting tag:', tag, 'at', matchStart);
    if (matchStart === null || !inputRef.current) return;
    const text = props.search.value;
    const cursor = inputRef.current.selectionStart || 0;

    const before = text.substring(0, matchStart);
    const after = text.substring(cursor);

    const newValue = before + tag + ' ' + after;
    props.search.setValue(newValue);
    setShowSuggestions(false);

    requestAnimationFrame(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        const newCursorPos = before.length + tag.length + 1;
        inputRef.current.setSelectionRange(newCursorPos, newCursorPos);
      }
    });
  };

  return (
    <div
      style={{
        display: 'flex',
        gap: '.5rem',
        position: 'sticky',
        top: 0,
        background: 'var(--background-secondary)',
        zIndex: 10,
        padding: '.5rem',
      }}
    >
      <div style={{ position: 'relative', flexGrow: 1 }}>
        <input
          ref={inputRef}
          type="text"
          placeholder="Search tasks..."
          style={{ width: '100%', padding: '1rem', boxSizing: 'border-box' }}
          value={props.search.value}
          onInput={handleInput}
          onSelect={handleSelect}
          onKeyUp={handleSelect}
        />
        {showSuggestions && (
          <div
            style={{
              position: 'absolute',
              top: '100%',
              left: 0,
              background: 'var(--background-primary)',
              border: '1px solid var(--border-color)',
              borderRadius: '.2rem',
              zIndex: 20,
              maxHeight: '200px',
              overflowY: 'auto',
              width: '100%',
              boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
            }}
          >
            {suggestions.map((tag: string) => (
              <div
                key={tag}
                onClick={() => insertTag(tag)}
                style={{
                  padding: '0.5rem 1rem',
                  cursor: 'pointer',
                  borderBottom: '1px solid var(--border-color)',
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.background =
                    'var(--background-secondary)')
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.background = 'transparent')
                }
              >
                {tag}
              </div>
            ))}
          </div>
        )}
      </div>

      {props.onAdd && (
        <button
          onClick={props.onAdd}
          style={{
            cursor: 'pointer',
            padding: '1rem',
            borderRadius: '.2rem',
            fontWeight: 'bold',
          }}
        >
          +
        </button>
      )}

      <button
        onClick={() => {
          if (props.edit.enabled && props.edit.onCommit) {
            props.edit.onCommit();
          } else {
            props.edit.setEnabled((prev) => !prev);
          }
        }}
        style={{
          cursor: 'pointer',
          background: props.edit.enabled ? 'green' : undefined,
          padding: '1rem',
          borderRadius: '.2rem',
          fontWeight: 'bold',
        }}
      >
        {props.edit.enabled ? 'Commit' : 'Edit'}
      </button>
      {props.tasksPageLink && (
        <button
          onClick={() =>
            app.workspace.openLinkText(
              '/01 Project Management/✅ Tasks.md',
              '/01 Project Management/✅ Tasks.md',
            )
          }
          style={{
            cursor: 'pointer',
            background: props.edit.enabled ? 'green' : undefined,
            padding: '1rem',
            borderRadius: '.2rem',
            fontWeight: 'bold',
          }}
        >
          {
            <img
              src={externalLinkIcon}
              width="18"
              height="18"
              style={{ display: 'block', filter: 'invert(1)' }}
            />
          }
        </button>
      )}
    </div>
  );
};

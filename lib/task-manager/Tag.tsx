export const Tag: React.FC<{
  tag: string;
  setHovered: (tag: string | null) => void;
}> = ({ tag, setHovered }) => (
  <span
    onMouseOver={(e) => {
      e.stopPropagation();
      setHovered(null);
    }}
    onClick={(e) => {
      e.stopPropagation();
      app.internalPlugins.plugins['global-search'].instance.openGlobalSearch(
        `tag:${tag}`,
      );
    }}
  >
    <dc.Markdown content={tag} />
  </span>
);

interface Props {
  title: string;
  items: string[];
  tone: "good" | "bad";
}

export default function Keywords({ title, items, tone }: Props) {
  return (
    <section className="keyword-group">
      <h3>{title}</h3>
      {items.length === 0 ? (
        <p className="empty-keywords">No keywords identified in this category.</p>
      ) : (
        <ul className={`chips ${tone}`}>
          {items.map((item, i) => <li key={i}>{item}</li>)}
        </ul>
      )}
    </section>
  );
}

// Each joint has a separate pivot so the forearm and hand can wave independently.
export default function Krish() {
  return (
    <div className="krish-greeting">
      <img
        src="/assets/krish.svg"
        className="krish"
        width="360"
        height="355"
        fetchPriority="high"
        alt="Krish, a grey cartoon alien waving hello"
      />
      <p>
        Hi! I’m <strong>Krish.</strong>
        <span>Welcome to my world!</span>
      </p>
    </div>
  );
}

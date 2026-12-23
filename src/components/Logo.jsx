import { asset } from '../config.js';

// Shows a devicon logo from /public/logos, or a 2-letter badge if there isn't one.
export default function Logo({ name, logo, size = 28 }) {
  if (logo) {
    return (
      <span className="logo" style={{ width: size + 12, height: size + 12 }}>
        <img src={asset(`logos/${logo}.svg`)} alt="" width={size} height={size} loading="lazy" />
      </span>
    );
  }
  const letters = name.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase();
  return (
    <span className="logo logo-text" style={{ width: size + 12, height: size + 12 }}>
      {letters}
    </span>
  );
}

import { COLOR_FIELDS, PRESETS } from './colors.js'

export default function ColorPanel({ colors, onChange }) {
  return (
    <div id="colors" className="panel" role="group" aria-label="Colors">
      <div className="presets">
        {Object.entries(PRESETS).map(([name, preset]) => (
          <button
            key={name}
            aria-pressed={COLOR_FIELDS.every(([key]) => preset[key] === colors[key])}
            onClick={() => onChange(preset)}
          >
            <span className="swatch" aria-hidden="true">
              {COLOR_FIELDS.map(([key]) => (
                <i key={key} style={{ background: preset[key] }} />
              ))}
            </span>
            {name}
          </button>
        ))}
      </div>
      {COLOR_FIELDS.map(([key, label]) => (
        <label key={key}>
          {label}
          <code>{colors[key]}</code>
          <input
            type="color"
            value={colors[key]}
            onChange={(e) => onChange({ ...colors, [key]: e.target.value })}
          />
        </label>
      ))}
    </div>
  )
}

export function TopBar({ hud }) {
  return (
    <div className="top-bar">
      <div className="stat-item">
        <span className="stat-value">{hud.ants}</span>
        <span>工蚁数量</span>
      </div>
      <div className="stat-item">
        <span className="stat-value" style={{ color: '#66bb6a' }}>
          {hud.food}
        </span>
        <span>巢穴存粮</span>
      </div>
      <div className="stat-item">
        <span className="stat-value" style={{ color: hud.queenColor }}>
          {hud.queenStatus}
        </span>
        <span>蚁后状态</span>
      </div>
    </div>
  );
}

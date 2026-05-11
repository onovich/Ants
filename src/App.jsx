import { useAntSimulation } from './logic/hooks/useAntSimulation.js';
import { SimulationScreen } from './view/screens/SimulationScreen.jsx';

export default function App() {
  const simulation = useAntSimulation();

  return (
    <div className="app-shell">
      <SimulationScreen {...simulation} />
    </div>
  );
}

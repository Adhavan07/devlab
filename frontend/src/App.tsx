import { Routes, Route } from 'react-router-dom'
import Dashboard from './components/Dashboard/Dashboard'
import LabView from './components/ScenarioView/LabView'
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/lab/:track/:slug" element={<LabView />} />
    </Routes>
  )
}

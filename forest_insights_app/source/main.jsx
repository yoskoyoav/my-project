import { createRoot } from 'react-dom/client';
import './styles.css';
import ForestInsightsAgent from '../../ForestInsightsAgent.jsx';
import { askModel, ModelSettings } from './model.jsx';
import { browserStorage } from './storage.js';

window.storage = browserStorage;
const host = { askModel, ModelSettings, maxLibraryFileMB: 100 };

createRoot(document.getElementById('root')).render(<ForestInsightsAgent host={host} />);

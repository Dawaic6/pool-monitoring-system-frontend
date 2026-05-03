import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Video, History, Bell, BarChart3, Settings, AlertCircle } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import LiveMonitoring from './pages/LiveMonitoring';
import DetectionHistory from './pages/DetectionHistory';
import AlertsPage from './pages/AlertsPage';
import Analytics from './pages/Analytics';
import SettingsPage from './pages/SettingsPage';
import { Toaster, toast } from 'react-hot-toast';

function App() {
  const [ws, setWs] = useState<WebSocket | null>(null);
  const enableWebSocket = import.meta.env.PROD || import.meta.env.VITE_ENABLE_WEBSOCKET === 'true';

  useEffect(() => {
    if (!enableWebSocket) {
      return;
    }

    // Connect to WebSocket for real-time updates only if backend supports it
    let websocket: WebSocket | null = null;
    let connectionTimeout: ReturnType<typeof setTimeout> | null = null;

    const connectWebSocket = () => {
      try {
        websocket = new WebSocket('ws://localhost:5000');

        // Set a timeout to close the connection if it doesn't connect within 2 seconds
        connectionTimeout = setTimeout(() => {
          if (websocket && websocket.readyState === WebSocket.CONNECTING) {
            websocket.close();
          }
        }, 2000);

        websocket.onopen = () => {
          if (connectionTimeout) clearTimeout(connectionTimeout);
          console.log('WebSocket connected');
          setWs(websocket);
        };

        websocket.onerror = () => {
          if (connectionTimeout) clearTimeout(connectionTimeout);
          // Silently fail - WebSocket is optional, app works without it
        };

        websocket.onclose = () => {
          if (connectionTimeout) clearTimeout(connectionTimeout);
          setWs(null);
        };

        websocket.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'NEW_DETECTION') {
              toast.custom((t) => (
              <div className={`${t.visible ? 'animate-enter' : 'animate-leave'} max-w-md w-full bg-white shadow-lg rounded-lg pointer-events-auto flex ring-1 ring-black ring-opacity-5`}>
                <div className="flex-1 w-0 p-4">
                  <div className="flex items-start">
                    <div className="shrink-0 pt-0.5">
                      {data.data.severity === 'high' ? (
                        <AlertCircle className="h-10 w-10 text-red-500" />
                      ) : (
                        <AlertCircle className="h-10 w-10 text-yellow-500" />
                      )}
                    </div>
                    <div className="ml-3 flex-1">
                      <p className="text-sm font-medium text-gray-900">
                        New Detection: {data.data.object}
                      </p>
                      <p className="mt-1 text-sm text-gray-500">
                        Confidence: {(data.data.confidence * 100).toFixed(1)}%
                      </p>
                      {data.alert && (
                        <p className="mt-1 text-sm font-semibold text-red-600">
                          ⚠️ Alert triggered!
                        </p>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex border-l border-gray-200">
                  <button
                    onClick={() => toast.dismiss(t.id)}
                    className="w-full border border-transparent rounded-none rounded-r-lg p-4 flex items-center justify-center text-sm font-medium text-indigo-600 hover:text-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    Close
                  </button>
                </div>
              </div>
            ), { duration: 5000 });
            }
          } catch (error) {
            console.error('Failed to parse WebSocket message:', error);
          }
        };
      } catch (error) {
        // Silently fail - WebSocket is optional
      }
    };

    connectWebSocket();
    
    return () => {
      if (connectionTimeout) clearTimeout(connectionTimeout);
      if (websocket) {
        websocket.close();
      }
    };
  }, [enableWebSocket]);

  return (
    <Router>
      <div className="flex h-screen bg-gray-100">
        <Toaster position="top-right" />
        <Sidebar />
        <div className="flex-1 overflow-auto">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/live" element={<LiveMonitoring ws={ws} />} />
            <Route path="/history" element={<DetectionHistory />} />
            <Route path="/alerts" element={<AlertsPage />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </div>
      </div>
    </Router>
  );
}

function Sidebar() {
  const location = useLocation();
  
  const navItems = [
    { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/live', icon: Video, label: 'Live Monitoring' },
    { path: '/history', icon: History, label: 'Detection History' },
    { path: '/alerts', icon: Bell, label: 'Alerts' },
    { path: '/analytics', icon: BarChart3, label: 'Analytics' },
    { path: '/settings', icon: Settings, label: 'Settings' },
  ];
  
  return (
    <div className="w-64 bg-gray-900 text-white flex flex-col">
      <div className="p-6">
        <h1 className="text-xl font-bold">Pool Monitor</h1>
        <p className="text-sm text-gray-400 mt-1">AI Contamination System</p>
      </div>
      <nav className="flex-1 mt-6">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center px-6 py-3 text-sm transition-colors ${
                isActive
                  ? 'bg-gray-800 text-white border-l-4 border-blue-500'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-white'
              }`}
            >
              <Icon className="h-5 w-5 mr-3" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export default App;
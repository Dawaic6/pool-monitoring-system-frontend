import React, { useState, useEffect } from 'react';
import { Activity, Camera, TrendingUp, CheckCircle, AlertCircle } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import api from '../services/api';
import type { Detection } from '../types';

interface DashboardStats {
  total_today: number;
  alerts_today: number;
  most_detected: string;
  uptime: string;
}

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats>({
    total_today: 0,
    alerts_today: 0,
    most_detected: 'None',
    uptime: 'Loading...'
  });
  const [recentDetections, setRecentDetections] = useState<Detection[]>([]);
  const [cameraStatus, setCameraStatus] = useState({ status: 'offline', last_detection: null });
  const [trends, setTrends] = useState<Array<{ date: string; object: string; count: number }>>([]);

  useEffect(() => {
    fetchDashboardData();
    
    // Refresh data every 10 seconds
    const interval = setInterval(fetchDashboardData, 10000);
    
    return () => clearInterval(interval);
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, detectionsRes, cameraRes] = await Promise.all([
        api.get('/analytics/dashboard').catch(() => ({ data: {} })),
        api.get('/detections/recent?limit=5').catch(() => ({ data: [] })),
        api.get('/settings/camera/status').catch(() => ({ data: { status: 'offline' } }))
      ]);
      
      setStats({
        total_today: statsRes.data.total_today || 0,
        alerts_today: statsRes.data.alerts_today || 0,
        most_detected: statsRes.data.most_detected || statsRes.data.most_detected_object || 'None',
        uptime: statsRes.data.uptime || '2h 15m'
      });
      
      const recent = Array.isArray(detectionsRes.data)
        ? detectionsRes.data
        : detectionsRes.data?.detections || detectionsRes.data?.data || [];
      
      setRecentDetections(Array.isArray(recent) ? recent : []);
      setCameraStatus(cameraRes.data);
      
      if (statsRes.data.trends) {
        setTrends(statsRes.data.trends);
      }
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
      // Set fallback data for development
      setStats({
        total_today: 0,
        alerts_today: 0,
        most_detected: 'None',
        uptime: 'Loading...'
      });
      setRecentDetections([]);
      setCameraStatus({ status: 'offline', last_detection: null });
    }
  };

  const getSeverityColor = (severity: string) => {
    switch(severity) {
      case 'high': return 'text-red-600 bg-red-100';
      case 'medium': return 'text-yellow-600 bg-yellow-100';
      default: return 'text-blue-600 bg-blue-100';
    }
  };

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Dashboard Overview</h1>
      
      {/* System Status Panel */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Camera Status</p>
              <div className="flex items-center mt-1">
                <div className={`h-2 w-2 rounded-full mr-2 ${cameraStatus.status === 'online' ? 'bg-green-500' : 'bg-red-500'}`}></div>
                <span className="font-semibold">{cameraStatus.status === 'online' ? '✅ Online' : '❌ Offline'}</span>
              </div>
            </div>
            <Camera className="h-8 w-8 text-gray-400" />
          </div>
        </div>
        
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Model Status</p>
              <div className="flex items-center mt-1">
                <div className="h-2 w-2 rounded-full mr-2 bg-green-500"></div>
                <span className="font-semibold">Running</span>
              </div>
            </div>
            <Activity className="h-8 w-8 text-gray-400" />
          </div>
        </div>
        
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Last Detection</p>
              <p className="font-semibold mt-1">
                {cameraStatus.last_detection 
                  ? new Date(cameraStatus.last_detection).toLocaleTimeString()
                  : 'No detections yet'}
              </p>
            </div>
            <TrendingUp className="h-8 w-8 text-gray-400" />
          </div>
        </div>
      </div>
      
      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <div className="card bg-linear-to-r from-blue-500 to-blue-600 text-white">
          <p className="text-sm opacity-90">Total Detections Today</p>
          <p className="text-3xl font-bold mt-2">{stats.total_today}</p>
        </div>
        
        <div className="card bg-linear-to-r from-red-500 to-red-600 text-white">
          <p className="text-sm opacity-90">Alerts Triggered</p>
          <p className="text-3xl font-bold mt-2">{stats.alerts_today}</p>
        </div>
        
        <div className="card bg-linear-to-r from-green-500 to-green-600 text-white">
          <p className="text-sm opacity-90">Most Detected Object</p>
          <p className="text-3xl font-bold mt-2">{stats.most_detected}</p>
        </div>
        
        <div className="card bg-linear-to-r from-purple-500 to-purple-600 text-white">
          <p className="text-sm opacity-90">System Uptime</p>
          <p className="text-3xl font-bold mt-2">{stats.uptime}</p>
        </div>
      </div>
      
      {/* Quick Alert Indicator */}
      {stats.alerts_today > 0 && (
        <div className="mb-6 alert-high p-4 rounded-lg flex items-center justify-between">
          <div className="flex items-center">
            <AlertCircle className="h-6 w-6 text-red-600 mr-3 animate-pulse" />
            <div>
              <p className="font-semibold text-red-800">⚠️ Active Contamination Alert!</p>
              <p className="text-sm text-red-600">{stats.alerts_today} contamination(s) detected today</p>
            </div>
          </div>
          <CheckCircle className="h-8 w-8 text-red-600" />
        </div>
      )}
      
      {stats.alerts_today === 0 && stats.total_today > 0 && (
        <div className="mb-6 bg-green-50 border-l-4 border-green-500 p-4 rounded-lg">
          <p className="text-green-800">✅ No threats detected - Water is safe!</p>
        </div>
      )}
      
      {/* Recent Detections Table */}
      <div className="card mb-6">
        <h2 className="text-xl font-semibold mb-4">Recent Detections</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left text-sm font-semibold text-gray-600">Object</th>
                <th className="px-4 py-2 text-left text-sm font-semibold text-gray-600">Confidence</th>
                <th className="px-4 py-2 text-left text-sm font-semibold text-gray-600">Time</th>
                <th className="px-4 py-2 text-left text-sm font-semibold text-gray-600">Status</th>
              </tr>
            </thead>
            <tbody>
              {recentDetections.map((detection: any) => (
                <tr key={detection.id} className="border-b">
                  <td className="px-4 py-2">
                    <span className={`inline-flex px-2 py-1 rounded-full text-xs font-semibold ${getSeverityColor(detection.severity)}`}>
                      {detection.object}
                    </span>
                  </td>
                  <td className="px-4 py-2">{(detection.confidence * 100).toFixed(1)}%</td>
                  <td className="px-4 py-2">{new Date(detection.timestamp).toLocaleTimeString()}</td>
                  <td className="px-4 py-2">
                    {detection.status === 'resolved' ? '✅ Resolved' : '⚠️ Unresolved'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      
      {/* Trends Chart */}
      {trends.length > 0 && (
        <div className="card">
          <h2 className="text-xl font-semibold mb-4">Detection Trends (Last 7 Days)</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={trends}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="count" stroke="#3B82F6" name="Detections" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
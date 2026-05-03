import React, { useState, useEffect } from 'react';
import { Bell, CheckCircle, Mail, Globe, AlertTriangle } from 'lucide-react';
import api from '../services/api';
import type { Alert } from '../types';
import { toast } from 'react-hot-toast';

const AlertsPage: React.FC = () => {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAlerts();
    // Refresh alerts every 5 seconds
    const interval = setInterval(fetchAlerts, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchAlerts = async () => {
    try {
      const response = await api.get('/alerts/active');
      setAlerts(response.data);
    } catch (error) {
      console.error('Failed to fetch alerts:', error);
    } finally {
      setLoading(false);
    }
  };

  const acknowledgeAlert = async (alertId: number) => {
    try {
      await api.patch(`/alerts/${alertId}/acknowledge`);
      toast.success('Alert acknowledged');
      fetchAlerts();
    } catch (error) {
      toast.error('Failed to acknowledge alert');
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch(severity) {
      case 'high': return <AlertTriangle className="h-6 w-6 text-red-600" />;
      case 'medium': return <AlertTriangle className="h-6 w-6 text-yellow-600" />;
      default: return <Bell className="h-6 w-6 text-blue-600" />;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch(severity) {
      case 'high': return 'bg-red-50 border-red-500';
      case 'medium': return 'bg-yellow-50 border-yellow-500';
      default: return 'bg-blue-50 border-blue-500';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-gray-500">Loading alerts...</div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Alerts & Notifications</h1>
        <div className="flex items-center space-x-2">
          <Bell className="h-5 w-5 text-red-600 animate-pulse" />
          <span className="font-semibold text-red-600">{alerts.length} Active Alerts</span>
        </div>
      </div>
      
      {/* Notification Channels Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div className="card">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Globe className="h-5 w-5 text-blue-600 mr-2" />
              <span className="font-medium">Web Notifications</span>
            </div>
            <span className="text-green-600">● Active</span>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Mail className="h-5 w-5 text-blue-600 mr-2" />
              <span className="font-medium">Email Notifications</span>
            </div>
            <span className="text-green-600">● Configured</span>
          </div>
        </div>
      </div>
      
      {/* Alerts List */}
      <div className="card">
        <h2 className="text-xl font-semibold mb-4">Active Alerts</h2>
        <div className="space-y-4">
          {alerts.length > 0 ? (
            alerts.map((alert) => (
              <div
                key={alert.id}
                className={`p-4 rounded-lg border-l-4 ${getSeverityColor(alert.severity)}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-3">
                    {getSeverityIcon(alert.severity)}
                    <div>
                      <div className="flex items-center space-x-2">
                        <h3 className="font-semibold">{alert.object_detected} Detected</h3>
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          alert.severity === 'high' ? 'bg-red-200 text-red-800' :
                          alert.severity === 'medium' ? 'bg-yellow-200 text-yellow-800' :
                          'bg-blue-200 text-blue-800'
                        }`}>
                          {alert.severity.toUpperCase()} Severity
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">
                        Detected at {new Date(alert.timestamp).toLocaleString()}
                      </p>
                      <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                        <span className="flex items-center">
                          <Mail className="h-3 w-3 mr-1" />
                          {alert.email_sent ? 'Email sent' : 'Email pending'}
                        </span>
                        <span className="flex items-center">
                          <Globe className="h-3 w-3 mr-1" />
                          {alert.web_notification_sent ? 'Web notification sent' : 'Pending'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => acknowledgeAlert(alert.id)}
                    className="flex items-center px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 transition text-sm"
                  >
                    <CheckCircle className="h-4 w-4 mr-1" />
                    Acknowledge
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-8">
              <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-3" />
              <p className="text-gray-600">No active alerts</p>
              <p className="text-sm text-gray-500">All systems are operating normally</p>
            </div>
          )}
        </div>
      </div>
      
      {/* Alert History Summary */}
      {alerts.length > 0 && (
        <div className="card mt-6">
          <h3 className="font-semibold text-lg mb-3">Alert Summary</h3>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">
                {alerts.filter(a => a.severity === 'high').length}
              </div>
              <div className="text-sm text-gray-600">High Severity</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">
                {alerts.filter(a => a.severity === 'medium').length}
              </div>
              <div className="text-sm text-gray-600">Medium Severity</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {alerts.filter(a => a.severity === 'low').length}
              </div>
              <div className="text-sm text-gray-600">Low Severity</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AlertsPage;
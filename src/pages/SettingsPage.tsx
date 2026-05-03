import React, { useState, useEffect } from 'react';
import { Bell, Camera, Database, Save, RefreshCw, Mail, Sliders } from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../services/api';

const SettingsPage: React.FC = () => {
  const [detectionSettings, setDetectionSettings] = useState({
    confidenceThreshold: 0.7,
    enabledClasses: ['Trash', 'Bottle', 'Animal', 'Food'],
    autoSaveImages: true,
    detectionInterval: 100
  });
  
  const [notificationSettings, setNotificationSettings] = useState({
    emailAlerts: true,
    webNotifications: true,
    soundAlerts: false,
    emailRecipients: ['supervisor@pool.com'],
    alertDelay: 5
  });
  
  const [cameraSettings, setCameraSettings] = useState({
    cameraSource: 'built-in',
    resolution: '1920x1080',
    fps: 30,
    autoFocus: true
  });
  
  const [systemSettings, setSystemSettings] = useState({
    databaseCleanupDays: 30,
    storageLimit: 10,
    autoBackup: true,
    logLevel: 'info'
  });
  const [cameraStatus, setCameraStatus] = useState<'online' | 'offline'>('offline');

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await api.get('/settings');
      const data = response.data;

      if (data.detection) setDetectionSettings(data.detection);
      if (data.notification) setNotificationSettings(data.notification);
      if (data.camera) {
        setCameraSettings(data.camera);
        if (data.camera.status) {
          setCameraStatus(data.camera.status);
        }
      }
      if (data.system) setSystemSettings(data.system);

      if (!data.detection && !data.notification && !data.camera && !data.system) {
        if (data.confidenceThreshold !== undefined) setDetectionSettings((prev) => ({ ...prev, confidenceThreshold: data.confidenceThreshold }));
        if (data.emailAlerts !== undefined) setNotificationSettings((prev) => ({ ...prev, ...data }));
      }

      toast.success('Settings loaded from backend');
    } catch (error) {
      console.warn('Backend settings load failed, falling back to local storage');
      const savedDetection = localStorage.getItem('detectionSettings');
      const savedNotification = localStorage.getItem('notificationSettings');
      const savedCamera = localStorage.getItem('cameraSettings');
      const savedSystem = localStorage.getItem('systemSettings');

      if (savedDetection) setDetectionSettings(JSON.parse(savedDetection));
      if (savedNotification) setNotificationSettings(JSON.parse(savedNotification));
      if (savedCamera) setCameraSettings(JSON.parse(savedCamera));
      if (savedSystem) setSystemSettings(JSON.parse(savedSystem));
    }
  };

  const saveSettings = async () => {
    try {
      await Promise.all([
        api.put('/settings/detection', detectionSettings),
        api.put('/settings/notification', notificationSettings),
        api.put('/settings/camera', cameraSettings),
        api.put('/settings/system', systemSettings)
      ]);

      localStorage.setItem('detectionSettings', JSON.stringify(detectionSettings));
      localStorage.setItem('notificationSettings', JSON.stringify(notificationSettings));
      localStorage.setItem('cameraSettings', JSON.stringify(cameraSettings));
      localStorage.setItem('systemSettings', JSON.stringify(systemSettings));

      toast.success('Settings saved successfully');
    } catch (error) {
      console.error('Failed to save settings:', error);
      toast.error('Failed to save settings to backend');
    }
  };

  const updateCameraStatus = async (status: 'online' | 'offline') => {
    try {
      await api.put('/settings/camera/status', { status });
      setCameraStatus(status);
      toast.success(`Camera status updated to ${status}`);
    } catch (error) {
      console.error('Failed to update camera status:', error);
      toast.error('Failed to update camera status');
    }
  };

  const clearAllData = async () => {
    try {
      await api.delete('/settings/clear-data');
      toast.success('All system data cleared');
    } catch (error) {
      console.error('Failed to clear data:', error);
      toast.error('Failed to clear data');
    }
  };

  const loadSettings = () => {
    fetchSettings();
  };

  const resetToDefault = () => {
    setDetectionSettings({
      confidenceThreshold: 0.7,
      enabledClasses: ['Trash', 'Bottle', 'Animal', 'Food'],
      autoSaveImages: true,
      detectionInterval: 100
    });
    setNotificationSettings({
      emailAlerts: true,
      webNotifications: true,
      soundAlerts: false,
      emailRecipients: ['supervisor@pool.com'],
      alertDelay: 5
    });
    setCameraSettings({
      cameraSource: 'built-in',
      resolution: '1920x1080',
      fps: 30,
      autoFocus: true
    });
    setSystemSettings({
      databaseCleanupDays: 30,
      storageLimit: 10,
      autoBackup: true,
      logLevel: 'info'
    });
    
    toast.success('Settings reset to default');
  };

  const toggleClass = (className: string) => {
    setDetectionSettings(prev => ({
      ...prev,
      enabledClasses: prev.enabledClasses.includes(className)
        ? prev.enabledClasses.filter(c => c !== className)
        : [...prev.enabledClasses, className]
    }));
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={loadSettings}
            className="flex items-center px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Load Settings
          </button>
          <button
            onClick={saveSettings}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            <Save className="h-4 w-4 mr-2" />
            Save Settings
          </button>
          <button
            onClick={resetToDefault}
            className="flex items-center px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition"
          >
            Reset to Default
          </button>
          <button
            onClick={clearAllData}
            className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
          >
            Clear Data
          </button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Detection Settings */}
        <div className="card">
          <div className="flex items-center mb-4">
            <Sliders className="h-5 w-5 mr-2 text-blue-600" />
            <h2 className="text-xl font-semibold">Detection Settings</h2>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Confidence Threshold: {(detectionSettings.confidenceThreshold * 100).toFixed(0)}%
              </label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={detectionSettings.confidenceThreshold}
                onChange={(e) => setDetectionSettings({ ...detectionSettings, confidenceThreshold: parseFloat(e.target.value) })}
                className="w-full"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Object Classes to Detect
              </label>
              <div className="space-y-2">
                {['Trash', 'Bottle', 'Animal', 'Food'].map(className => (
                  <label key={className} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={detectionSettings.enabledClasses.includes(className)}
                      onChange={() => toggleClass(className)}
                      className="mr-2"
                    />
                    <span>{className}</span>
                  </label>
                ))}
              </div>
            </div>
            
            <div>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={detectionSettings.autoSaveImages}
                  onChange={(e) => setDetectionSettings({ ...detectionSettings, autoSaveImages: e.target.checked })}
                  className="mr-2"
                />
                <span>Automatically save detection images</span>
              </label>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Detection Interval (ms)
              </label>
              <input
                type="number"
                value={detectionSettings.detectionInterval}
                onChange={(e) => setDetectionSettings({ ...detectionSettings, detectionInterval: parseInt(e.target.value) })}
                className="w-full border rounded-lg px-3 py-2"
              />
            </div>
          </div>
        </div>
        
        {/* Notification Settings */}
        <div className="card">
          <div className="flex items-center mb-4">
            <Bell className="h-5 w-5 mr-2 text-yellow-600" />
            <h2 className="text-xl font-semibold">Notification Settings</h2>
          </div>
          <div className="space-y-4">
            <div>
              <label className="flex items-center mb-2">
                <input
                  type="checkbox"
                  checked={notificationSettings.emailAlerts}
                  onChange={(e) => setNotificationSettings({ ...notificationSettings, emailAlerts: e.target.checked })}
                  className="mr-2"
                />
                <Mail className="h-4 w-4 mr-1" />
                <span>Enable Email Alerts</span>
              </label>
              {notificationSettings.emailAlerts && (
                <input
                  type="email"
                  placeholder="Email recipients (comma separated)"
                  value={notificationSettings.emailRecipients.join(', ')}
                  onChange={(e) => setNotificationSettings({ ...notificationSettings, emailRecipients: e.target.value.split(',').map(s => s.trim()) })}
                  className="w-full border rounded-lg px-3 py-2 mt-1"
                />
              )}
            </div>
            
            <div>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={notificationSettings.webNotifications}
                  onChange={(e) => setNotificationSettings({ ...notificationSettings, webNotifications: e.target.checked })}
                  className="mr-2"
                />
                <span>Enable Web Notifications</span>
              </label>
            </div>
            
            <div>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={notificationSettings.soundAlerts}
                  onChange={(e) => setNotificationSettings({ ...notificationSettings, soundAlerts: e.target.checked })}
                  className="mr-2"
                />
                <span>Enable Sound Alerts</span>
              </label>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Alert Delay (seconds)
              </label>
              <input
                type="number"
                value={notificationSettings.alertDelay}
                onChange={(e) => setNotificationSettings({ ...notificationSettings, alertDelay: parseInt(e.target.value) })}
                className="w-full border rounded-lg px-3 py-2"
              />
            </div>
          </div>
        </div>
        
        {/* Camera Settings */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center">
              <Camera className="h-5 w-5 mr-2 text-green-600" />
              <h2 className="text-xl font-semibold">Camera Settings</h2>
            </div>
            <div className="flex items-center space-x-2">
              <span className={`text-sm font-medium ${cameraStatus === 'online' ? 'text-green-600' : 'text-red-600'}`}>
                {cameraStatus === 'online' ? 'Online' : 'Offline'}
              </span>
              <button
                onClick={() => updateCameraStatus(cameraStatus === 'online' ? 'offline' : 'online')}
                className="px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm"
              >
                {cameraStatus === 'online' ? 'Set Offline' : 'Set Online'}
              </button>
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Camera Source
              </label>
              <select
                value={cameraSettings.cameraSource}
                onChange={(e) => setCameraSettings({ ...cameraSettings, cameraSource: e.target.value })}
                className="w-full border rounded-lg px-3 py-2"
              >
                <option value="built-in">Built-in Camera</option>
                <option value="external">External Camera</option>
                <option value="ip">IP Camera</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Resolution
              </label>
              <select
                value={cameraSettings.resolution}
                onChange={(e) => setCameraSettings({ ...cameraSettings, resolution: e.target.value })}
                className="w-full border rounded-lg px-3 py-2"
              >
                <option value="640x480">640x480</option>
                <option value="1280x720">1280x720 (HD)</option>
                <option value="1920x1080">1920x1080 (Full HD)</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                FPS
              </label>
              <input
                type="number"
                value={cameraSettings.fps}
                onChange={(e) => setCameraSettings({ ...cameraSettings, fps: parseInt(e.target.value) })}
                className="w-full border rounded-lg px-3 py-2"
              />
            </div>
            
            <div>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={cameraSettings.autoFocus}
                  onChange={(e) => setCameraSettings({ ...cameraSettings, autoFocus: e.target.checked })}
                  className="mr-2"
                />
                <span>Auto Focus</span>
              </label>
            </div>
          </div>
        </div>
        
        {/* System Settings */}
        <div className="card">
          <div className="flex items-center mb-4">
            <Database className="h-5 w-5 mr-2 text-purple-600" />
            <h2 className="text-xl font-semibold">System Settings</h2>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Database Cleanup (days)
              </label>
              <input
                type="number"
                value={systemSettings.databaseCleanupDays}
                onChange={(e) => setSystemSettings({ ...systemSettings, databaseCleanupDays: parseInt(e.target.value) })}
                className="w-full border rounded-lg px-3 py-2"
              />
              <p className="text-xs text-gray-500 mt-1">Auto-delete records older than X days</p>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Storage Limit (GB)
              </label>
              <input
                type="number"
                value={systemSettings.storageLimit}
                onChange={(e) => setSystemSettings({ ...systemSettings, storageLimit: parseInt(e.target.value) })}
                className="w-full border rounded-lg px-3 py-2"
              />
            </div>
            
            <div>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={systemSettings.autoBackup}
                  onChange={(e) => setSystemSettings({ ...systemSettings, autoBackup: e.target.checked })}
                  className="mr-2"
                />
                <span>Enable Automatic Backup</span>
              </label>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Log Level
              </label>
              <select
                value={systemSettings.logLevel}
                onChange={(e) => setSystemSettings({ ...systemSettings, logLevel: e.target.value })}
                className="w-full border rounded-lg px-3 py-2"
              >
                <option value="debug">Debug</option>
                <option value="info">Info</option>
                <option value="warning">Warning</option>
                <option value="error">Error</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
import React, { useState, useEffect, useRef } from 'react';
import { Play, Square, Sliders, AlertCircle, Activity, Camera } from 'lucide-react';
import { toast } from 'sonner';
import api from '../services/api';
import type { Detection } from '../types';

interface RealTimeEvent {
  id: number;
  object: string;
  timestamp: string;
  isAlert: boolean;
  confidence: number;
}

const LiveMonitoring: React.FC<{ ws: WebSocket | null }> = ({ ws }) => {
  const [isStreaming, setIsStreaming] = useState(false);
  const [isDetectionEnabled, setIsDetectionEnabled] = useState(true);
  const [confidenceThreshold, setConfidenceThreshold] = useState(0.7);
  const [currentDetections, setCurrentDetections] = useState<Detection[]>([]);
  const [realTimeEvents, setRealTimeEvents] = useState<RealTimeEvent[]>([]);
  const [objectCounts, setObjectCounts] = useState<Record<string, number>>({});
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [simulateLoading, setSimulateLoading] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (ws) {
      ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.type === 'NEW_DETECTION' && isDetectionEnabled) {
          processDetectionFromBackend(data.data);
        }
      };
    }
  }, [ws, isDetectionEnabled, confidenceThreshold]);

  const addDetectionToFeed = (detection: Detection) => {
    const newEvent: RealTimeEvent = {
      id: detection.id,
      object: detection.object,
      timestamp: new Date().toLocaleTimeString(),
      isAlert: detection.confidence > 0.8,
      confidence: detection.confidence
    };
    
    setRealTimeEvents(prev => [newEvent, ...prev].slice(0, 50));
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setIsStreaming(true);
        toast.success('Camera started successfully');
        
        // Start drawing bounding boxes
        drawBoundingBoxes();
      }
    } catch (error) {
      console.error('Error accessing camera:', error);
      toast.error('Failed to access camera');
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach(track => track.stop());
      videoRef.current.srcObject = null;
      setIsStreaming(false);
      toast.info('Camera stopped');
    }
  };

  const drawBoundingBoxes = () => {
    if (!videoRef.current || !canvasRef.current || !isStreaming) return;
    
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    
    const draw = () => {
      if (videoRef.current && canvasRef.current) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        
        ctx.drawImage(videoRef.current, 0, 0, canvasRef.current.width, canvasRef.current.height);
        
        // Draw bounding boxes for current detections
        currentDetections.forEach(detection => {
          if (detection.bounding_box) {
            const { x, y, width, height } = detection.bounding_box;
            const color = detection.confidence > 0.8 ? '#EF4444' : '#F59E0B';
            
            ctx.strokeStyle = color;
            ctx.lineWidth = 2;
            ctx.strokeRect(x, y, width, height);
            
            ctx.fillStyle = color;
            ctx.font = '14px Arial';
            ctx.fillText(
              `${detection.object} (${(detection.confidence * 100).toFixed(1)}%)`,
              x,
              y - 5
            );
          }
        });
        
        requestAnimationFrame(draw);
      }
    };
    
    draw();
  };

  const processDetectionFromBackend = (detection: Detection) => {
    if (!isDetectionEnabled || detection.confidence < confidenceThreshold) return;

    setObjectCounts(prev => ({
      ...prev,
      [detection.object]: (prev[detection.object] || 0) + 1
    }));

    setCurrentDetections(prev => [...prev, detection].slice(-10));
    addDetectionToFeed(detection);

    if (detection.severity === 'high') {
      toast.error(`⚠️ High severity: ${detection.object} detected!`);
    } else if (detection.severity === 'medium') {
      toast.warning(`⚠️ ${detection.object} detected`);
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      setSelectedFile(event.target.files[0]);
    }
  };

  const uploadImage = async () => {
    if (!selectedFile) {
      toast.error('Please select an image to upload');
      return;
    }

    const formData = new FormData();
    formData.append('image', selectedFile);

    setUploading(true);
    try {
      const response = await api.post('/detections/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (response.data) {
        processDetectionFromBackend(response.data);
        toast.success('Image uploaded and detection processed');
      }
    } catch (error: any) {
      console.error('Upload failed:', error);
      if (error.response?.status === 500) {
        toast.error('Backend not available - upload feature disabled');
      } else {
        toast.error('Failed to upload image for detection');
      }
    } finally {
      setUploading(false);
    }
  };

  const simulateDetection = async () => {
    setSimulateLoading(true);
    try {
      const response = await api.post('/detections/simulate');
      if (response.data) {
        processDetectionFromBackend(response.data);
        toast.success('Simulated detection completed');
      }
    } catch (error: any) {
      console.error('Simulation failed:', error);
      if (error.response?.status === 500) {
        // Fallback: simulate locally for development
        const severity = Math.random() > 0.7 ? 'high' as const : Math.random() > 0.4 ? 'medium' as const : 'low' as const;
        const mockDetection: Detection = {
          id: Date.now(),
          object: ['Trash', 'Bottle', 'Animal', 'Food'][Math.floor(Math.random() * 4)],
          confidence: 0.7 + Math.random() * 0.3,
          timestamp: new Date().toISOString(),
          image_url: '',
          status: 'unresolved',
          severity
        };
        processDetectionFromBackend(mockDetection);
        toast.success('Simulated detection (local fallback)');
      } else {
        toast.error('Failed to simulate detection');
      }
    } finally {
      setSimulateLoading(false);
    }
  };

  const getSeverityBadge = (confidence: number) => {
    if (confidence > 0.8) return 'bg-red-100 text-red-800';
    if (confidence > 0.6) return 'bg-yellow-100 text-yellow-800';
    return 'bg-blue-100 text-blue-800';
  };

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Live Monitoring</h1>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Video Stream Section */}
        <div className="lg:col-span-2">
          <div className="card">
            <div className="relative">
              <video
                ref={videoRef}
                className="w-full rounded-lg bg-gray-900"
                style={{ display: isStreaming ? 'block' : 'none' }}
              />
              <canvas
                ref={canvasRef}
                className="w-full rounded-lg absolute top-0 left-0"
                style={{ display: isStreaming ? 'block' : 'none' }}
              />
              {!isStreaming && (
                <div className="aspect-video bg-gray-900 rounded-lg flex items-center justify-center">
                  <Camera className="h-16 w-16 text-gray-600" />
                  <p className="text-gray-500 ml-3">Camera is offline</p>
                </div>
              )}
            </div>
            
            {/* Controls */}
            <div className="mt-4 flex space-x-3">
              {!isStreaming ? (
                <button
                  onClick={startCamera}
                  className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
                >
                  <Play className="h-4 w-4 mr-2" />
                  Start Camera
                </button>
              ) : (
                <button
                  onClick={stopCamera}
                  className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
                >
                  <Square className="h-4 w-4 mr-2" />
                  Stop Camera
                </button>
              )}
              
              <button
                onClick={() => setIsDetectionEnabled(!isDetectionEnabled)}
                className={`flex items-center px-4 py-2 rounded-lg transition ${
                  isDetectionEnabled
                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                    : 'bg-gray-600 text-white hover:bg-gray-700'
                }`}
              >
                <Activity className="h-4 w-4 mr-2" />
                {isDetectionEnabled ? 'Detection ON' : 'Detection OFF'}
              </button>
            </div>
            
            {/* Confidence Threshold Slider */}
            <div className="mt-4">
              <label className="text-sm text-gray-600 flex items-center">
                <Sliders className="h-4 w-4 mr-2" />
                Confidence Threshold: {(confidenceThreshold * 100).toFixed(0)}%
              </label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={confidenceThreshold}
                onChange={(e) => setConfidenceThreshold(parseFloat(e.target.value))}
                className="w-full mt-2"
              />
            </div>

            <div className="mt-6">
              <h3 className="text-sm font-medium text-gray-700 mb-3">Detection Tools</h3>
              <div className="space-y-3">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="w-full text-sm text-gray-700 border rounded-lg px-3 py-2"
                />
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={uploadImage}
                    disabled={uploading || !selectedFile}
                    className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
                  >
                    <Camera className="h-4 w-4 mr-2" />
                    {uploading ? 'Uploading...' : 'Upload Image'}
                  </button>
                  <button
                    onClick={simulateDetection}
                    disabled={simulateLoading}
                    className="flex items-center px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition disabled:opacity-50"
                  >
                    <Activity className="h-4 w-4 mr-2" />
                    {simulateLoading ? 'Simulating...' : 'Simulate Detection'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        {/* Detection Overlay & Real-Time Events */}
        <div className="lg:col-span-1">
          {/* Current Frame Detections */}
          <div className="card mb-6">
            <h3 className="font-semibold text-lg mb-3">Current Frame Detections</h3>
            <div className="space-y-2">
              {currentDetections.length > 0 ? (
                currentDetections.map((detection, idx) => (
                  <div key={idx} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                    <div>
                      <span className={`inline-flex px-2 py-1 rounded-full text-xs font-semibold ${getSeverityBadge(detection.confidence)}`}>
                        {detection.object}
                      </span>
                    </div>
                    <div className="text-sm">
                      Confidence: {(detection.confidence * 100).toFixed(1)}%
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-gray-500 text-center py-4">No detections in current frame</p>
              )}
            </div>
          </div>
          
          {/* Object Counts */}
          <div className="card mb-6">
            <h3 className="font-semibold text-lg mb-3">Object Count (Today)</h3>
            <div className="space-y-2">
              {Object.entries(objectCounts).map(([object, count]) => (
                <div key={object} className="flex justify-between items-center">
                  <span className="text-gray-700">{object}</span>
                  <span className="font-semibold text-blue-600">{count}</span>
                </div>
              ))}
              {Object.keys(objectCounts).length === 0 && (
                <p className="text-gray-500 text-center py-4">No objects detected yet</p>
              )}
            </div>
          </div>
          
          {/* Real-Time Event Feed */}
          <div className="card">
            <h3 className="font-semibold text-lg mb-3 flex items-center">
              <Activity className="h-5 w-5 mr-2 text-blue-600 animate-pulse" />
              Real-Time Events
            </h3>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {realTimeEvents.map((event) => (
                <div
                  key={event.id}
                  className={`p-3 rounded-lg ${
                    event.isAlert ? 'bg-red-50 border-l-4 border-red-500' : 'bg-gray-50'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      {event.isAlert && <AlertCircle className="h-4 w-4 text-red-500 inline mr-1" />}
                      <span className="font-medium">{event.object}</span>
                    </div>
                    <span className="text-xs text-gray-500">{event.timestamp}</span>
                  </div>
                  <div className="text-sm text-gray-600 mt-1">
                    Confidence: {(event.confidence * 100).toFixed(1)}%
                  </div>
                </div>
              ))}
              {realTimeEvents.length === 0 && (
                <p className="text-gray-500 text-center py-4">Waiting for detections...</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveMonitoring;
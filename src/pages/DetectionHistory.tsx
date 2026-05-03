import React, { useState, useEffect } from 'react';
import { Search, Filter, Download, Calendar, Image as ImageIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../services/api';
import type { Detection } from '../types';
import { Toaster, toast } from 'sonner';

const DetectionHistory: React.FC = () => {
  const [detections, setDetections] = useState<Detection[]>([]);
  const [filteredDetections, setFilteredDetections] = useState<Detection[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedDetection, setSelectedDetection] = useState<Detection | null>(null);
  const [filters, setFilters] = useState({
    objectType: '',
    dateRange: { start: '', end: '' },
    minConfidence: 0,
    status: ''
  });
  const itemsPerPage = 10;

  useEffect(() => {
    fetchDetections();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [detections, filters]);

  const fetchDetections = async () => {
    try {
      const response = await api.get('/detections');
      
      // Normalize the response to always be an array
      let detectionsData = Array.isArray(response.data)
        ? response.data
        : response.data?.detections || response.data?.data || [];
      
      // Ensure all items have required fields
      detectionsData = detectionsData.map((d: any) => ({
        id: d.id,
        object: d.object,
        confidence: d.confidence,
        timestamp: d.timestamp,
        image_url: d.image_url || '',
        status: d.status || 'unresolved',
        severity: d.severity || 'low'
      }));
      
      setDetections(detectionsData);
      setFilteredDetections(detectionsData);
    } catch (error) {
      console.error('Failed to fetch detections:', error);
      toast.error('Failed to load detection history');
      setDetections([]);
      setFilteredDetections([]);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...detections];
    
    if (filters.objectType) {
      filtered = filtered.filter(d => d.object === filters.objectType);
    }
    
    if (filters.dateRange.start) {
      filtered = filtered.filter(d => new Date(d.timestamp) >= new Date(filters.dateRange.start));
    }
    
    if (filters.dateRange.end) {
      filtered = filtered.filter(d => new Date(d.timestamp) <= new Date(filters.dateRange.end));
    }
    
    if (filters.minConfidence > 0) {
      filtered = filtered.filter(d => d.confidence >= filters.minConfidence);
    }
    
    if (filters.status) {
      filtered = filtered.filter(d => d.status === filters.status);
    }
    
    setFilteredDetections(filtered);
    setCurrentPage(1);
  };

  const downloadFile = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getFilenameFromContentDisposition = (contentDisposition?: string) => {
    if (!contentDisposition) return undefined;
    const match = /filename="?([^";]+)"?/.exec(contentDisposition);
    return match ? match[1] : undefined;
  };

  const exportData = async (format: 'csv' | 'pdf') => {
    try {
      const endpoint = format === 'csv' ? '/analytics/export/csv' : '/analytics/export/pdf';
      const response = await api.get(endpoint, { responseType: 'blob' });

      const filename = getFilenameFromContentDisposition(response.headers['content-disposition']) || `detections_export.${format}`;
      downloadFile(response.data, filename);
      toast.success(`${format.toUpperCase()} export downloaded`);
    } catch (error) {
      console.error('Export failed:', error);
      toast.error(`Failed to export ${format.toUpperCase()}`);
    }
  };

  const getUniqueObjects = () => {
    const objects = new Set(detections.map(d => d.object));
    return Array.from(objects);
  };

  const getSeverityColor = (severity?: string) => {
    switch(severity) {
      case 'high': return 'text-red-600 bg-red-100';
      case 'medium': return 'text-yellow-600 bg-yellow-100';
      default: return 'text-blue-600 bg-blue-100';
    }
  };

  // Ensure filteredDetections is always an array
  const safeFilteredDetections = Array.isArray(filteredDetections) ? filteredDetections : [];
  
  const paginatedDetections = safeFilteredDetections.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const totalPages = Math.ceil(safeFilteredDetections.length / itemsPerPage);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-gray-500">Loading detection history...</div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Detection History</h1>
        <div className="flex space-x-3">
          <button
            onClick={() => exportData('csv')}
            className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
          >
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </button>
          <button
            onClick={() => exportData('pdf')}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            <Download className="h-4 w-4 mr-2" />
            Export PDF
          </button>
        </div>
      </div>
      
      {/* Filters */}
      <div className="card mb-6">
        <div className="flex items-center mb-4">
          <Filter className="h-5 w-5 mr-2 text-gray-600" />
          <h2 className="text-lg font-semibold">Filters</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Object Type</label>
            <select
              value={filters.objectType}
              onChange={(e) => setFilters({ ...filters, objectType: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
            >
              <option value="">All</option>
              {getUniqueObjects().map(obj => (
                <option key={obj} value={obj}>{obj}</option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
            <input
              type="date"
              value={filters.dateRange.start}
              onChange={(e) => setFilters({ ...filters, dateRange: { ...filters.dateRange, start: e.target.value } })}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
            <input
              type="date"
              value={filters.dateRange.end}
              onChange={(e) => setFilters({ ...filters, dateRange: { ...filters.dateRange, end: e.target.value } })}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Min Confidence</label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={filters.minConfidence}
              onChange={(e) => setFilters({ ...filters, minConfidence: parseFloat(e.target.value) })}
              className="w-full mt-2"
            />
            <div className="text-sm text-gray-600 mt-1">{(filters.minConfidence * 100).toFixed(0)}%</div>
          </div>
        </div>
      </div>
      
      {/* Data Table */}
      <div className="card">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">ID</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Image</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Object</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Confidence</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Timestamp</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Status</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedDetections.map((detection) => (
                <tr key={detection.id} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm">#{detection.id}</td>
                  <td className="px-4 py-3">
                    {detection.image_url ? (
                      <img
                        src={`http://localhost:5000${detection.image_url}`}
                        alt="Detection"
                        className="h-10 w-10 object-cover rounded cursor-pointer"
                        onClick={() => setSelectedDetection(detection)}
                      />
                    ) : (
                      <ImageIcon className="h-10 w-10 text-gray-400" />
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex px-2 py-1 rounded-full text-xs font-semibold ${getSeverityColor(detection.severity)}`}>
                      {detection.object}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm">{(detection.confidence * 100).toFixed(1)}%</td>
                  <td className="px-4 py-3 text-sm">{new Date(detection.timestamp).toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex px-2 py-1 rounded-full text-xs font-semibold ${
                      detection.status === 'resolved' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {detection.status === 'resolved' ? 'Resolved' : 'Unresolved'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => setSelectedDetection(detection)}
                      className="text-blue-600 hover:text-blue-800 text-sm"
                    >
                      View Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-between items-center mt-4">
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="flex items-center px-3 py-1 border rounded hover:bg-gray-50 disabled:opacity-50"
            >
              <ChevronLeft className="h-4 w-4 mr-1" />
              Previous
            </button>
            <span className="text-sm text-gray-600">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="flex items-center px-3 py-1 border rounded hover:bg-gray-50 disabled:opacity-50"
            >
              Next
              <ChevronRight className="h-4 w-4 ml-1" />
            </button>
          </div>
        )}
      </div>
      
      {/* Image Viewer Modal */}
      {selectedDetection && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={() => setSelectedDetection(null)}>
          <div className="bg-white rounded-lg max-w-2xl w-full mx-4" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 border-b">
              <h3 className="text-xl font-semibold">Detection Details</h3>
            </div>
            <div className="p-4">
              {selectedDetection.image_url && (
                <img
                  src={`http://localhost:5000${selectedDetection.image_url}`}
                  alt="Detection"
                  className="w-full rounded-lg mb-4"
                />
              )}
              <div className="space-y-2">
                <p><strong>Object:</strong> {selectedDetection.object}</p>
                <p><strong>Confidence:</strong> {(selectedDetection.confidence * 100).toFixed(1)}%</p>
                <p><strong>Timestamp:</strong> {new Date(selectedDetection.timestamp).toLocaleString()}</p>
                <p><strong>Status:</strong> {selectedDetection.status}</p>
                {selectedDetection.severity && (
                  <p><strong>Severity:</strong> <span className="capitalize">{selectedDetection.severity}</span></p>
                )}
              </div>
            </div>
            <div className="p-4 border-t flex justify-end">
              <button
                onClick={() => setSelectedDetection(null)}
                className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DetectionHistory;
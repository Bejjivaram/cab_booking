import React, { useState, useEffect } from 'react';
import { useRide } from '../context/RideContext';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import './BookRide.css';

const BookRide = () => {
  const [formData, setFormData] = useState({
    pickupLocation: {
      address: '',
      coordinates: { lat: 0, lng: 0 }
    },
    dropoffLocation: {
      address: '',
      coordinates: { lat: 0, lng: 0 }
    },
    rideType: 'economy',
    paymentMethod: 'card',
    scheduledTime: '',
    specialRequests: ''
  });
  const [estimatedFare, setEstimatedFare] = useState(0);
  const [loading, setLoading] = useState(false);
  const { requestRide, currentRide } = useRide();
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const rideTypes = [
    { id: 'economy', name: 'Economy', description: 'Affordable rides', price: '$', icon: '🚗' },
    { id: 'premium', name: 'Premium', description: 'Comfortable rides', price: '$$', icon: '🚙' },
    { id: 'luxury', name: 'Luxury', description: 'Premium experience', price: '$$$', icon: '🚘' },
    { id: 'shared', name: 'Shared', description: 'Share with others', price: '$', icon: '🚐' }
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleLocationChange = (field, address) => {
    // In a real app, you'd use Google Maps API to get coordinates
    setFormData(prev => ({
      ...prev,
      [field]: {
        address,
        coordinates: { lat: Math.random() * 90, lng: Math.random() * 180 }
      }
    }));
    calculateEstimatedFare();
  };

  const calculateEstimatedFare = () => {
    // Simple fare calculation - in real app, use distance calculation
    const baseFares = { economy: 5, premium: 8, luxury: 15, shared: 3 };
    const distance = Math.random() * 20 + 2; // Mock distance
    const fare = baseFares[formData.rideType] + (distance * 1.5);
    setEstimatedFare(fare.toFixed(2));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Check authentication first
    if (!isAuthenticated) {
      toast.error('Please login to book a ride');
      navigate('/login');
      return;
    }
    
    if (!formData.pickupLocation.address || !formData.dropoffLocation.address) {
      toast.error('Please enter both pickup and dropoff locations');
      return;
    }

    setLoading(true);
    const result = await requestRide({
      ...formData,
      estimatedFare: parseFloat(estimatedFare)
    });
    
    if (result.success) {
      // Form will be hidden and ride tracking will show
    }
    setLoading(false);
  };

  useEffect(() => {
    calculateEstimatedFare();
  }, [formData.rideType]);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast.info('Please login to book a ride');
      navigate('/login');
    }
  }, [authLoading, isAuthenticated, navigate]);

  // Show loading while checking authentication
  if (authLoading) {
    return (
      <div className="book-ride">
        <div className="container">
          <div className="loading-spinner">
            <div className="spinner"></div>
            <p>Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  // Don't render if not authenticated (will redirect)
  if (!isAuthenticated) {
    return null;
  }

  if (currentRide) {
    return (
      <div className="ride-tracking">
        <div className="container">
          <div className="tracking-card">
            <h2>Your Ride</h2>
            <div className="ride-status">
              <div className="status-indicator">
                <span className={`status-dot ${currentRide.status}`}></span>
                <span className="status-text">{currentRide.status.replace('_', ' ').toUpperCase()}</span>
              </div>
            </div>
            
            <div className="ride-details">
              <div className="location-info">
                <div className="location">
                  <span className="location-icon">📍</span>
                  <div>
                    <strong>Pickup</strong>
                    <p>{currentRide.pickupLocation.address}</p>
                  </div>
                </div>
                <div className="location">
                  <span className="location-icon">🎯</span>
                  <div>
                    <strong>Dropoff</strong>
                    <p>{currentRide.dropoffLocation.address}</p>
                  </div>
                </div>
              </div>
              
              {currentRide.driver && (
                <div className="driver-info">
                  <h3>Driver Information</h3>
                  <div className="driver-card">
                    <div className="driver-avatar">👨‍💼</div>
                    <div className="driver-details">
                      <h4>{currentRide.driver.user?.firstName} {currentRide.driver.user?.lastName}</h4>
                      <p>{currentRide.driver.vehicle?.make} {currentRide.driver.vehicle?.model}</p>
                      <p>⭐ {currentRide.driver.rating?.average || 5.0}</p>
                    </div>
                    <div className="driver-actions">
                      <button className="btn btn-outline">📞 Call</button>
                      <button className="btn btn-outline">💬 Message</button>
                    </div>
                  </div>
                </div>
              )}
              
              <div className="ride-map">
                <div className="map-placeholder">
                  🗺️ Map View
                  <p>Real-time tracking would be implemented here</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="book-ride">
      <div className="container">
        <div className="book-ride-header">
          <h1>Book Your Ride</h1>
          <p>Enter your trip details and we'll find you a driver</p>
        </div>

        <div className="booking-form-container">
          <form onSubmit={handleSubmit} className="booking-form">
            <div className="locations-section">
              <div className="form-group">
                <label className="form-label">Pickup Location</label>
                <input
                  type="text"
                  className="form-control location-input"
                  placeholder="Enter pickup address"
                  value={formData.pickupLocation.address}
                  onChange={(e) => handleLocationChange('pickupLocation', e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Dropoff Location</label>
                <input
                  type="text"
                  className="form-control location-input"
                  placeholder="Enter destination address"
                  value={formData.dropoffLocation.address}
                  onChange={(e) => handleLocationChange('dropoffLocation', e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="ride-types-section">
              <h3>Choose Ride Type</h3>
              <div className="ride-types">
                {rideTypes.map(type => (
                  <div
                    key={type.id}
                    className={`ride-type ${formData.rideType === type.id ? 'selected' : ''}`}
                    onClick={() => setFormData(prev => ({ ...prev, rideType: type.id }))}
                  >
                    <div className="ride-type-icon">{type.icon}</div>
                    <div className="ride-type-info">
                      <h4>{type.name}</h4>
                      <p>{type.description}</p>
                      <span className="price">{type.price}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="options-section">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Payment Method</label>
                  <select
                    name="paymentMethod"
                    value={formData.paymentMethod}
                    onChange={handleInputChange}
                    className="form-control"
                  >
                    <option value="card">Credit/Debit Card</option>
                    <option value="cash">Cash</option>
                    <option value="wallet">Wallet</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Schedule (Optional)</label>
                  <input
                    type="datetime-local"
                    name="scheduledTime"
                    value={formData.scheduledTime}
                    onChange={handleInputChange}
                    className="form-control"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Special Requests</label>
                <textarea
                  name="specialRequests"
                  value={formData.specialRequests}
                  onChange={handleInputChange}
                  className="form-control"
                  placeholder="Any special requirements..."
                  rows="3"
                />
              </div>
            </div>

            <div className="fare-estimate">
              <div className="fare-info">
                <span>Estimated Fare:</span>
                <span className="fare-amount">${estimatedFare}</span>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-large btn-full"
              disabled={loading}
            >
              {loading ? 'Requesting Ride...' : 'Book Ride'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default BookRide;

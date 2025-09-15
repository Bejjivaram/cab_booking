import React, { useState, useEffect } from 'react';
import { useRide } from '../context/RideContext';
import './RideHistory.css';

const RideHistory = () => {
  const { fetchRideHistory, rateRide } = useRide();
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRide, setSelectedRide] = useState(null);
  const [rating, setRating] = useState(5);
  const [review, setReview] = useState('');

  useEffect(() => {
    loadRideHistory();
  }, []);

  const loadRideHistory = async () => {
    setLoading(true);
    const data = await fetchRideHistory();
    setRides(data.rides || []);
    setLoading(false);
  };

  const handleRateRide = async (e) => {
    e.preventDefault();
    if (selectedRide) {
      await rateRide(selectedRide._id, rating, review);
      setSelectedRide(null);
      setRating(5);
      setReview('');
      loadRideHistory();
    }
  };

  if (loading) {
    return <div className="loading">Loading ride history...</div>;
  }

  return (
    <div className="ride-history">
      <div className="container">
        <h1>Ride History</h1>
        
        {rides.length === 0 ? (
          <div className="empty-state">
            <h3>No rides yet</h3>
            <p>Your completed rides will appear here.</p>
          </div>
        ) : (
          <div className="rides-list">
            {rides.map(ride => (
              <div key={ride._id} className="ride-card">
                <div className="ride-header">
                  <div className="ride-date">
                    {new Date(ride.createdAt).toLocaleDateString()}
                  </div>
                  <div className={`ride-status ${ride.status}`}>
                    {ride.status.replace('_', ' ').toUpperCase()}
                  </div>
                </div>
                
                <div className="ride-route">
                  <div className="location">
                    <span className="location-icon">📍</span>
                    <span>{ride.pickupLocation.address}</span>
                  </div>
                  <div className="route-line"></div>
                  <div className="location">
                    <span className="location-icon">🎯</span>
                    <span>{ride.dropoffLocation.address}</span>
                  </div>
                </div>
                
                <div className="ride-details">
                  <div className="detail-item">
                    <span>Ride Type:</span>
                    <span>{ride.rideType}</span>
                  </div>
                  <div className="detail-item">
                    <span>Fare:</span>
                    <span>${ride.actualFare?.toFixed(2) || ride.estimatedFare?.toFixed(2)}</span>
                  </div>
                  <div className="detail-item">
                    <span>Payment:</span>
                    <span>{ride.paymentMethod}</span>
                  </div>
                </div>
                
                {ride.status === 'completed' && !ride.rating?.userRating && (
                  <button 
                    className="btn btn-primary"
                    onClick={() => setSelectedRide(ride)}
                  >
                    Rate Ride
                  </button>
                )}
                
                {ride.rating?.userRating && (
                  <div className="ride-rating">
                    <span>Your Rating: {'⭐'.repeat(ride.rating.userRating)}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        
        {selectedRide && (
          <div className="rating-modal">
            <div className="modal-content">
              <h3>Rate Your Ride</h3>
              <form onSubmit={handleRateRide}>
                <div className="rating-section">
                  <label>Rating:</label>
                  <div className="star-rating">
                    {[1, 2, 3, 4, 5].map(star => (
                      <button
                        key={star}
                        type="button"
                        className={`star ${star <= rating ? 'active' : ''}`}
                        onClick={() => setRating(star)}
                      >
                        ⭐
                      </button>
                    ))}
                  </div>
                </div>
                
                <div className="form-group">
                  <label>Review (Optional):</label>
                  <textarea
                    value={review}
                    onChange={(e) => setReview(e.target.value)}
                    placeholder="Share your experience..."
                    rows="3"
                  />
                </div>
                
                <div className="modal-actions">
                  <button type="submit" className="btn btn-primary">
                    Submit Rating
                  </button>
                  <button 
                    type="button" 
                    className="btn btn-secondary"
                    onClick={() => setSelectedRide(null)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default RideHistory;

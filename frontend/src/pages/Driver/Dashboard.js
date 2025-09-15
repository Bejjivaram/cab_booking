import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './Dashboard.css';

const DriverDashboard = () => {
  const [driverProfile, setDriverProfile] = useState(null);
  const [earnings, setEarnings] = useState({});
  const [stats, setStats] = useState({});
  const [rides, setRides] = useState([]);
  const [status, setStatus] = useState('offline');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDriverData();
  }, []);

  const fetchDriverData = async () => {
    try {
      const [profileRes, earningsRes, ridesRes] = await Promise.all([
        axios.get('/api/drivers/profile'),
        axios.get('/api/drivers/earnings'),
        axios.get('/api/drivers/rides?limit=5')
      ]);
      
      setDriverProfile(profileRes.data.driver);
      setEarnings(earningsRes.data.earnings);
      setStats(earningsRes.data.stats);
      setRides(ridesRes.data.rides);
      setStatus(profileRes.data.driver.status);
    } catch (error) {
      console.error('Failed to fetch driver data:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (newStatus) => {
    try {
      await axios.patch('/api/drivers/status', { status: newStatus });
      setStatus(newStatus);
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  };

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  if (!driverProfile) {
    return (
      <div className="driver-registration">
        <div className="container">
          <h2>Complete Your Driver Profile</h2>
          <p>Please complete your driver registration to start earning.</p>
          <button className="btn btn-primary">Complete Registration</button>
        </div>
      </div>
    );
  }

  return (
    <div className="driver-dashboard">
      <div className="container">
        <div className="dashboard-header">
          <h1>Driver Dashboard</h1>
          <div className="status-controls">
            <label>Status:</label>
            <select 
              value={status} 
              onChange={(e) => updateStatus(e.target.value)}
              className="status-select"
            >
              <option value="offline">Offline</option>
              <option value="online">Online</option>
              <option value="busy">Busy</option>
              <option value="break">On Break</option>
            </select>
          </div>
        </div>

        <div className="earnings-section">
          <h2>Earnings Overview</h2>
          <div className="earnings-grid">
            <div className="earning-card">
              <h3>Today</h3>
              <div className="earning-amount">${earnings.today?.toFixed(2) || '0.00'}</div>
            </div>
            <div className="earning-card">
              <h3>This Week</h3>
              <div className="earning-amount">${earnings.thisWeek?.toFixed(2) || '0.00'}</div>
            </div>
            <div className="earning-card">
              <h3>This Month</h3>
              <div className="earning-amount">${earnings.thisMonth?.toFixed(2) || '0.00'}</div>
            </div>
            <div className="earning-card">
              <h3>Total</h3>
              <div className="earning-amount">${earnings.total?.toFixed(2) || '0.00'}</div>
            </div>
          </div>
        </div>

        <div className="stats-section">
          <h2>Statistics</h2>
          <div className="stats-grid">
            <div className="stat-item">
              <span className="stat-label">Total Rides:</span>
              <span className="stat-value">{stats.totalRides || 0}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Completed:</span>
              <span className="stat-value">{stats.completedRides || 0}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Rating:</span>
              <span className="stat-value">⭐ {driverProfile.rating?.average?.toFixed(1) || '5.0'}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Distance:</span>
              <span className="stat-value">{stats.totalDistance?.toFixed(1) || '0'} km</span>
            </div>
          </div>
        </div>

        <div className="recent-rides">
          <h2>Recent Rides</h2>
          {rides.length === 0 ? (
            <p>No recent rides</p>
          ) : (
            <div className="rides-list">
              {rides.map(ride => (
                <div key={ride._id} className="ride-card">
                  <div className="ride-info">
                    <div className="ride-route">
                      <span className="pickup">📍 {ride.pickupLocation.address}</span>
                      <span className="dropoff">🎯 {ride.dropoffLocation.address}</span>
                    </div>
                    <div className="ride-details">
                      <span className="ride-date">
                        {new Date(ride.createdAt).toLocaleDateString()}
                      </span>
                      <span className={`ride-status ${ride.status}`}>
                        {ride.status.replace('_', ' ').toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <div className="ride-fare">
                    ${ride.actualFare?.toFixed(2) || ride.estimatedFare?.toFixed(2) || '0.00'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DriverDashboard;

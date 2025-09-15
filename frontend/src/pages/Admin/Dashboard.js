import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './Dashboard.css';

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalDrivers: 0,
    totalRides: 0,
    activeRides: 0
  });
  const [pendingDrivers, setPendingDrivers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, driversRes] = await Promise.all([
        axios.get('/api/admin/dashboard'),
        axios.get('/api/admin/drivers/pending')
      ]);
      
      setStats(statsRes.data);
      setPendingDrivers(driversRes.data.drivers);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const approveDriver = async (driverId) => {
    try {
      await axios.patch(`/api/admin/drivers/${driverId}/approve`);
      setPendingDrivers(prev => prev.filter(driver => driver._id !== driverId));
    } catch (error) {
      console.error('Failed to approve driver:', error);
    }
  };

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  return (
    <div className="admin-dashboard">
      <div className="container">
        <h1>Admin Dashboard</h1>
        
        <div className="stats-grid">
          <div className="stat-card">
            <h3>Total Users</h3>
            <div className="stat-number">{stats.totalUsers}</div>
          </div>
          <div className="stat-card">
            <h3>Total Drivers</h3>
            <div className="stat-number">{stats.totalDrivers}</div>
          </div>
          <div className="stat-card">
            <h3>Total Rides</h3>
            <div className="stat-number">{stats.totalRides}</div>
          </div>
          <div className="stat-card">
            <h3>Active Rides</h3>
            <div className="stat-number">{stats.activeRides}</div>
          </div>
        </div>

        <div className="pending-drivers">
          <h2>Pending Driver Approvals</h2>
          {pendingDrivers.length === 0 ? (
            <p>No pending driver applications</p>
          ) : (
            <div className="drivers-list">
              {pendingDrivers.map(driver => (
                <div key={driver._id} className="driver-card">
                  <div className="driver-info">
                    <h4>{driver.user.firstName} {driver.user.lastName}</h4>
                    <p>Email: {driver.user.email}</p>
                    <p>Phone: {driver.user.phone}</p>
                    <p>License: {driver.licenseNumber}</p>
                    <p>Vehicle: {driver.vehicle.make} {driver.vehicle.model}</p>
                  </div>
                  <div className="driver-actions">
                    <button 
                      className="btn btn-success"
                      onClick={() => approveDriver(driver._id)}
                    >
                      Approve
                    </button>
                    <button className="btn btn-danger">Reject</button>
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

export default AdminDashboard;

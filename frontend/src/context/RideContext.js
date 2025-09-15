import React, { createContext, useState, useContext, useEffect } from 'react';
import api from '../utils/api';
import { toast } from 'react-toastify';
import io from 'socket.io-client';

const RideContext = createContext();

export const useRide = () => {
  const context = useContext(RideContext);
  if (!context) {
    throw new Error('useRide must be used within a RideProvider');
  }
  return context;
};

export const RideProvider = ({ children }) => {
  const [currentRide, setCurrentRide] = useState(null);
  const [rideHistory, setRideHistory] = useState([]);
  const [socket, setSocket] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Initialize socket connection
    const newSocket = io(process.env.REACT_APP_SERVER_URL || 'http://localhost:5002');
    setSocket(newSocket);

    // Listen for ride updates
    newSocket.on('ride-accepted', (data) => {
      toast.success('Driver found! Your ride has been accepted.');
      fetchCurrentRide();
    });

    newSocket.on('ride-status-update', (data) => {
      setCurrentRide(prev => prev ? { ...prev, status: data.status } : null);
      
      const statusMessages = {
        'driver_assigned': 'Driver is on the way!',
        'driver_arrived': 'Driver has arrived at pickup location',
        'in_progress': 'Your ride is in progress',
        'completed': 'Ride completed successfully!'
      };
      
      if (statusMessages[data.status]) {
        toast.info(statusMessages[data.status]);
      }
    });

    newSocket.on('ride-cancelled', (data) => {
      toast.error('Your ride has been cancelled.');
      setCurrentRide(null);
    });

    return () => newSocket.close();
  }, []);

  const requestRide = async (rideData) => {
    setLoading(true);
    try {
      console.log('Requesting ride with data:', rideData);
      const response = await api.post('/rides/request', rideData);
      console.log('Ride request response:', response.data);
      setCurrentRide(response.data.ride);
      
      // Join ride room for real-time updates
      if (socket) {
        socket.emit('join-ride', response.data.ride._id);
      }
      
      toast.success('Ride requested successfully! Looking for nearby drivers...');
      return { success: true, ride: response.data.ride };
    } catch (error) {
      console.error('Ride request error:', error);
      console.error('Error response:', error.response?.data);
      toast.error(error.response?.data?.message || 'Failed to request ride');
      return { success: false, message: error.response?.data?.message };
    } finally {
      setLoading(false);
    }
  };

  const cancelRide = async (rideId, reason) => {
    try {
      await api.patch(`/rides/${rideId}/cancel`, { reason });
      setCurrentRide(null);
      toast.success('Ride cancelled successfully');
      return { success: true };
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to cancel ride');
      return { success: false };
    }
  };

  const rateRide = async (rideId, rating, review) => {
    try {
      await api.patch(`/rides/${rideId}/rate`, { rating, review });
      toast.success('Thank you for your feedback!');
      fetchRideHistory();
      return { success: true };
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to rate ride');
      return { success: false };
    }
  };

  const fetchCurrentRide = async () => {
    try {
      const response = await api.get('/rides/my-rides?status=requested,accepted,driver_assigned,driver_arrived,in_progress');
      const activeRide = response.data.rides.find(ride => 
        ['requested', 'accepted', 'driver_assigned', 'driver_arrived', 'in_progress'].includes(ride.status)
      );
      setCurrentRide(activeRide || null);
    } catch (error) {
      console.error('Failed to fetch current ride:', error);
    }
  };

  const fetchRideHistory = async (page = 1) => {
    try {
      const response = await api.get(`/rides/my-rides?page=${page}&limit=10`);
      setRideHistory(response.data.rides);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch ride history:', error);
      return { rides: [], total: 0 };
    }
  };

  const getRideDetails = async (rideId) => {
    try {
      const response = await api.get(`/rides/${rideId}`);
      return { success: true, ride: response.data.ride };
    } catch (error) {
      return { success: false, message: error.response?.data?.message };
    }
  };

  const value = {
    currentRide,
    rideHistory,
    loading,
    requestRide,
    cancelRide,
    rateRide,
    fetchCurrentRide,
    fetchRideHistory,
    getRideDetails,
    socket
  };

  return (
    <RideContext.Provider value={value}>
      {children}
    </RideContext.Provider>
  );
};

export { RideContext };

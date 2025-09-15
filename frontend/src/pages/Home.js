import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Home.css';

const Home = () => {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="home">
      {/* Hero Section */}
      <section className="hero">
        <div className="container">
          <div className="hero-content">
            <div className="hero-text">
              <h1>Your Reliable Ride Partner</h1>
              <p>Book a cab instantly and travel safely with our trusted drivers. Available 24/7 in your city.</p>
              <div className="hero-buttons">
                {isAuthenticated ? (
                  <Link to="/book-ride" className="btn btn-primary btn-large">
                    Book a Ride Now
                  </Link>
                ) : (
                  <>
                    <Link to="/register" className="btn btn-primary btn-large">
                      Get Started
                    </Link>
                    <Link to="/login" className="btn btn-secondary btn-large">
                      Sign In
                    </Link>
                  </>
                )}
              </div>
            </div>
            <div className="hero-image">
              <div className="car-illustration">🚗</div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features">
        <div className="container">
          <h2 className="section-title">Why Choose CabBook?</h2>
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">⚡</div>
              <h3>Instant Booking</h3>
              <p>Book your ride in seconds with our easy-to-use app. No waiting, no hassle.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🛡️</div>
              <h3>Safe & Secure</h3>
              <p>All our drivers are verified and vehicles are regularly inspected for your safety.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">💰</div>
              <h3>Affordable Rates</h3>
              <p>Transparent pricing with no hidden charges. Pay what you see upfront.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">📍</div>
              <h3>Real-time Tracking</h3>
              <p>Track your ride in real-time and share your trip with family and friends.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">⭐</div>
              <h3>Top-rated Drivers</h3>
              <p>Our drivers are highly rated by customers for their professionalism and service.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🕒</div>
              <h3>24/7 Available</h3>
              <p>Need a ride at any time? We're available round the clock to serve you.</p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="how-it-works">
        <div className="container">
          <h2 className="section-title">How It Works</h2>
          <div className="steps">
            <div className="step">
              <div className="step-number">1</div>
              <h3>Book Your Ride</h3>
              <p>Enter your pickup and drop-off locations</p>
            </div>
            <div className="step">
              <div className="step-number">2</div>
              <h3>Get Matched</h3>
              <p>We'll find the nearest available driver for you</p>
            </div>
            <div className="step">
              <div className="step-number">3</div>
              <h3>Track & Ride</h3>
              <p>Track your driver and enjoy your comfortable ride</p>
            </div>
            <div className="step">
              <div className="step-number">4</div>
              <h3>Pay & Rate</h3>
              <p>Pay securely and rate your experience</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta">
        <div className="container">
          <div className="cta-content">
            <h2>Ready to Get Started?</h2>
            <p>Join thousands of satisfied customers who trust CabBook for their daily commute.</p>
            {!isAuthenticated && (
              <Link to="/register" className="btn btn-primary btn-large">
                Sign Up Now
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;

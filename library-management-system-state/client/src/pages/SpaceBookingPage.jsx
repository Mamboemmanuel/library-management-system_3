import { useEffect, useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const DEFAULT_SPACES = [
  { id: 'study-room-a', name: 'Study Room A (4 Seats)' },
  { id: 'study-room-b', name: 'Study Room B (6 Seats)' },
  { id: 'quiet-pod-1', name: 'Quiet Pod 1 (Solo)' },
  { id: 'media-lab', name: 'Media & Collaboration Lab' },
];

export default function SpaceBookingPage() {
  const [spaces, setSpaces] = useState(DEFAULT_SPACES);
  const [spaceId, setSpaceId] = useState(DEFAULT_SPACES[0].id);
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [status, setStatus] = useState({ type: '', message: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadSpaces() {
      try {
        const res = await fetch(`${API_URL}/spaces`, { signal: controller.signal });
        if (!res.ok) return;
        const data = await res.json();
        const list = Array.isArray(data) ? data : data.data ?? [];
        if (list.length > 0) {
          setSpaces(list);
          setSpaceId(list[0].id);
        }
      } catch {
        // Keep fallback spaces list if /spaces is not yet exposed
      }
    }

    loadSpaces();
    return () => controller.abort();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: '', message: '' });

    if (endTime <= startTime) {
      setStatus({
        type: 'error',
        message: 'End time must be after start time.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          spaceId,
          date,
          startTime,
          endTime,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || `Booking failed (HTTP ${response.status})`);
      }

      const selectedSpace = spaces.find((s) => s.id === spaceId);
      setStatus({
        type: 'success',
        message: `Reserved ${selectedSpace?.name || 'study space'} on ${date} from ${startTime} to ${endTime}.`,
      });
    } catch (err) {
      setStatus({
        type: 'error',
        message: err.message || 'Unable to submit booking.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="booking-card">
      <h1>Book a Study Space</h1>
      <p className="auth-subtitle">Select a library room or pod, date, and time slot.</p>

      {status.message && (
        <div
          className={`state-box ${status.type === 'error' ? 'state-error' : 'state-success'}`}
          role="alert"
        >
          <p>{status.message}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="stack-form">
        <div className="form-field">
          <label htmlFor="booking-space">Study Space</label>
          <select
            id="booking-space"
            value={spaceId}
            onChange={(e) => setSpaceId(e.target.value)}
            required
          >
            {spaces.map((space) => (
              <option key={space.id} value={space.id}>
                {space.name}
              </option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="booking-date">Date</label>
          <input
            id="booking-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>

        <div className="form-row">
          <div className="form-field">
            <label htmlFor="booking-start-time">Start Time</label>
            <input
              id="booking-start-time"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="booking-end-time">End Time</label>
            <input
              id="booking-end-time"
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
            />
          </div>
        </div>

        <button type="submit" disabled={submitting} className="primary-btn">
          {submitting ? 'Submitting reservation...' : 'Confirm Reservation'}
        </button>
      </form>
    </section>
  );
}

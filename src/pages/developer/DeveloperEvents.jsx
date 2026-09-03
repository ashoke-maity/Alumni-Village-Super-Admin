import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import axios from "../../apis/axios";
import socket from "../../socket/socket";
import { PageTransition } from "../../components/layout";
import EventForm from "./forms/EventForm";

const DeveloperEvents = () => {
  const location = useLocation();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editEvent, setEditEvent] = useState(null);
  const [editForm, setEditForm] = useState({ eventName: "", eventDate: "", eventLocation: "", eventDescription: "", eventSummary: "", mediaUrl: "" });
  const [editMediaFile, setEditMediaFile] = useState(null);
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("developerAuthToken");
      const response = await axios.get(`${import.meta.env.VITE_DEVELOPER_API_URL}/developer/events`, { headers: { Authorization: `Bearer ${token}` } });
      setEvents(response.data.events || (Array.isArray(response.data.data) && response.data.data) || (Array.isArray(response.data) && response.data) || []);
    } catch (err) { console.error("Failed to fetch events:", err); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchEvents(); }, []);

  useEffect(() => {
    const handleNewEvent = (newEvent) => setEvents(prev => { if (prev.some(e => e._id === newEvent._id)) return prev; return [newEvent, ...prev]; });
    const handleEventEdited = (editedEvent) => setEvents(prev => prev.map(e => e._id === editedEvent._id ? editedEvent : e));
    const handleEventDeleted = (id) => setEvents(prev => prev.filter(e => e._id !== id));
    socket.on("new_event", handleNewEvent); socket.on("eventEdited", handleEventEdited); socket.on("eventDeleted", handleEventDeleted);
    return () => { socket.off("new_event", handleNewEvent); socket.off("eventEdited", handleEventEdited); socket.off("eventDeleted", handleEventDeleted); };
  }, []);

  const handleEventSubmitSuccess = (newEvent) => { setEvents(prev => [newEvent, ...prev]); setShowForm(false); };

  const handleDeleteEvent = async (eventId) => {
    if (!window.confirm("Delete this event?")) return;
    try {
      const token = localStorage.getItem("developerAuthToken");
      await axios.delete(`${import.meta.env.VITE_DEVELOPER_API_URL}/developer/event/${eventId}`, { headers: { Authorization: `Bearer ${token}` } });
      setEvents(events.filter(e => e._id !== eventId));
    } catch { alert("Failed to delete event."); }
  };

  const openEditModal = (event) => {
    setEditEvent(event);
    setEditForm({ eventName: event.eventName || "", eventDate: event.eventDate ? event.eventDate.slice(0, 10) : "", eventLocation: event.eventLocation || "", eventDescription: event.eventDescription || "", eventSummary: event.eventSummary || "", mediaUrl: event.mediaUrl || "" });
    setEditMediaFile(null); setEditError(null); setIsEditModalOpen(true);
  };

  const closeEditModal = () => { setIsEditModalOpen(false); setEditEvent(null); setEditError(null); };
  const handleEditFormChange = (e) => { const { name, value } = e.target; setEditForm(prev => ({ ...prev, [name]: value })); };
  const handleEditMediaChange = (e) => { setEditMediaFile(e.target.files[0] || null); };

  const handleEditFormSubmit = async (e) => {
    e.preventDefault(); setEditLoading(true); setEditError(null);
    try {
      const token = localStorage.getItem("developerAuthToken");
      if (editMediaFile) {
        const formData = new FormData();
        Object.entries(editForm).forEach(([key, value]) => formData.append(key, value));
        formData.append("media", editMediaFile);
        await axios.put(`${import.meta.env.VITE_DEVELOPER_API_URL}/developer/event/${editEvent._id}`, formData, { headers: { Authorization: `Bearer ${token}`, "Content-Type": "multipart/form-data" } });
      } else {
        await axios.put(`${import.meta.env.VITE_DEVELOPER_API_URL}/developer/event/${editEvent._id}`, editForm, { headers: { Authorization: `Bearer ${token}` } });
      }
      await fetchEvents(); closeEditModal();
    } catch { setEditError("Failed to update event."); }
    finally { setEditLoading(false); }
  };

  const isVideo = (url) => url && (/\.(mp4|webm|ogg)$/i.test(url) || /\/video\/upload\//.test(url) || (url.includes("cloudinary") && url.includes("/video/")));

  return (
    <PageTransition locationKey={location.pathname}>
      <div className="cr-page">
        {/* Page Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em", color: "#6b7280", marginBottom: "3px" }}>Campus Calendar</div>
            <div style={{ fontSize: "18px", fontWeight: 700, color: "#111827" }}>Events Management</div>
          </div>
          <button onClick={() => setShowForm(!showForm)} className={`cr-btn ${showForm ? "cr-btn-secondary" : "cr-btn-primary"}`}>
            {showForm ? "Cancel" : <><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="13" height="13"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> Add Event</>}
          </button>
        </div>

        {/* New Event Form */}
        {showForm && (
          <div className="cr-panel">
            <div className="cr-panel-header"><span className="cr-panel-title">Create New Event</span></div>
            <div style={{ padding: "16px" }}><EventForm onSubmitSuccess={handleEventSubmitSuccess} /></div>
          </div>
        )}

        {/* Events Table */}
        <div className="cr-panel">
          <div className="cr-panel-header">
            <span className="cr-panel-title">Scheduled Events</span>
            {!loading && <span className="cr-badge cr-badge-blue">{events.length} events</span>}
          </div>
          {loading ? (
            <div style={{ padding: "32px", textAlign: "center", color: "#9ca3af", fontSize: "13px" }}>Loading events...</div>
          ) : events.length === 0 ? (
            <div style={{ padding: "48px", textAlign: "center", color: "#9ca3af" }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="32" height="32" style={{ margin: "0 auto 10px", display: "block", color: "#d1d5db" }}><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
              <div style={{ fontSize: "13px", fontWeight: 600 }}>No events posted yet</div>
            </div>
          ) : (
            <table className="cr-table">
              <thead>
                <tr>
                  <th>Event Name</th>
                  <th>Date</th>
                  <th>Location</th>
                  <th>Summary</th>
                  <th style={{ width: "80px" }}>Media</th>
                  <th style={{ width: "80px" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {events.map(event => (
                  <tr key={event._id}>
                    <td style={{ fontWeight: 600, color: "#111827" }}>{event.eventName || event.name}</td>
                    <td style={{ fontSize: "12px", fontFamily: "'JetBrains Mono', monospace", color: "#374151", whiteSpace: "nowrap" }}>
                      {event.eventDate ? new Date(event.eventDate).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—"}
                    </td>
                    <td style={{ fontSize: "12px", color: "#6b7280" }}>{event.eventLocation || "—"}</td>
                    <td style={{ fontSize: "12px", color: "#6b7280", maxWidth: "200px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{event.eventSummary || "—"}</td>
                    <td>
                      {(event.mediaUrl || event.media) ? (
                        isVideo(event.mediaUrl || event.media)
                          ? <span className="cr-badge cr-badge-purple">VIDEO</span>
                          : <span className="cr-badge cr-badge-blue">IMAGE</span>
                      ) : <span className="cr-badge cr-badge-gray">NONE</span>}
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "4px" }}>
                        <button onClick={() => openEditModal(event)} className="cr-btn cr-btn-ghost" style={{ padding: "4px 6px" }} title="Edit">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="13" height="13"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                        </button>
                        <button onClick={() => handleDeleteEvent(event._id)} className="cr-btn cr-btn-ghost" style={{ padding: "4px 6px", color: "#9ca3af" }}
                          onMouseEnter={e => e.currentTarget.style.color = "#dc2626"}
                          onMouseLeave={e => e.currentTarget.style.color = "#9ca3af"} title="Delete">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="13" height="13"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Edit Modal */}
        {isEditModalOpen && (
          <div className="cr-modal-overlay" onClick={() => !editLoading && closeEditModal()}>
            <div className="cr-modal" onClick={e => e.stopPropagation()}>
              <div className="cr-modal-header">
                <span className="cr-modal-title">Edit Event — {editEvent?.eventName}</span>
                <button onClick={closeEditModal} disabled={editLoading} className="cr-btn cr-btn-ghost" style={{ padding: "4px" }}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              </div>
              <div className="cr-modal-body">
                {editError && <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderLeft: "3px solid #dc2626", padding: "8px 12px", borderRadius: "3px", fontSize: "12px", color: "#b91c1c", marginBottom: "12px" }}>{editError}</div>}
                <form id="edit-event-form" onSubmit={handleEditFormSubmit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <div><label className="cr-label">Event Name</label><input type="text" name="eventName" value={editForm.eventName} onChange={handleEditFormChange} className="cr-input" required /></div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                    <div><label className="cr-label">Date</label><input type="date" name="eventDate" value={editForm.eventDate} onChange={handleEditFormChange} className="cr-input" required /></div>
                    <div><label className="cr-label">Location</label><input type="text" name="eventLocation" value={editForm.eventLocation} onChange={handleEditFormChange} className="cr-input" required /></div>
                  </div>
                  <div><label className="cr-label">Summary</label><textarea name="eventSummary" value={editForm.eventSummary} onChange={handleEditFormChange} className="cr-input" rows={2} style={{ resize: "vertical" }} required /></div>
                  <div><label className="cr-label">Description</label><textarea name="eventDescription" value={editForm.eventDescription} onChange={handleEditFormChange} className="cr-input" rows={3} style={{ resize: "vertical" }} required /></div>
                  <div>
                    <label className="cr-label">Media URL</label>
                    <input type="text" name="mediaUrl" value={editForm.mediaUrl} onChange={handleEditFormChange} className="cr-input" placeholder="Paste image/video URL" style={{ marginBottom: "6px" }} />
                    <input type="file" accept="image/*,video/*" onChange={handleEditMediaChange} className="cr-input" disabled={editLoading} style={{ padding: "6px" }} />
                  </div>
                </form>
              </div>
              <div className="cr-modal-footer">
                <button onClick={closeEditModal} className="cr-btn cr-btn-secondary">Cancel</button>
                <button type="submit" form="edit-event-form" disabled={editLoading} className="cr-btn cr-btn-primary">{editLoading ? "Saving..." : "Save Changes"}</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  );
};

export default DeveloperEvents;

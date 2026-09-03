import React, { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import axios from "../../apis/axios";
import socket from '../../socket/socket'
import { PageTransition } from '../../components/layout'
import StoryForm from "./forms/StoryForm"

const apiBaseUrl = import.meta.env.VITE_DEVELOPER_API_URL

const DeveloperStories = () => {
  const location = useLocation()
  const [stories, setStories] = useState([])
  const [loading, setLoading] = useState(true)
  const [editStoryId, setEditStoryId] = useState(null)
  const [editStory, setEditStory] = useState(null)
  const [showForm, setShowForm] = useState(false);

  // Listen for newly created stories from localStorage (preserved)
  useEffect(() => {
    const checkForNewStories = () => {
      try {
        const savedStories = localStorage.getItem('createdStories');
        if (savedStories) {
          const parsedStories = JSON.parse(savedStories);
          if (Array.isArray(parsedStories) && parsedStories.length > 0) {
            if (stories.length === 0 || JSON.stringify(stories) !== JSON.stringify(parsedStories)) {
              setStories(parsedStories);
            }
          }
        }
      } catch (e) { console.error("Error checking localStorage stories:", e); }
    };
    checkForNewStories();
    const intervalId = setInterval(checkForNewStories, 2000);
    return () => clearInterval(intervalId);
  }, [stories]);

  const fetchStories = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem("developerAuthToken")
      const savedStories = localStorage.getItem('createdStories');
      if (savedStories) {
        const parsedStories = JSON.parse(savedStories);
        if (Array.isArray(parsedStories) && parsedStories.length > 0) { setStories(parsedStories); setLoading(false); return; }
      }
      const response = await axios.get(`${apiBaseUrl}/developer/stories`, { headers: { Authorization: `Bearer ${token}` } })
      setStories(response.data.stories || (Array.isArray(response.data.data) && response.data.data) || (Array.isArray(response.data) && response.data) || [])
    } catch (err) { console.error("Error fetching stories:", err); setStories([]); }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchStories() }, [])

  useEffect(() => {
    const handleNewStory = (s) => setStories(prev => { if (prev.some(x => x._id === s._id)) return prev; return [s, ...prev]; });
    const handleStoryEdited = (s) => setStories(prev => prev.map(x => x._id === s._id ? s : x));
    const handleStoryDeleted = (id) => setStories(prev => prev.filter(x => x._id !== id));
    socket.on("new_story", handleNewStory); socket.on("storyEdited", handleStoryEdited); socket.on("storyDeleted", handleStoryDeleted);
    return () => { socket.off("new_story", handleNewStory); socket.off("storyEdited", handleStoryEdited); socket.off("storyDeleted", handleStoryDeleted); };
  }, []);

  const handleDeleteStory = async (storyId) => {
    if (!window.confirm("Delete this story?")) return
    try {
      const token = localStorage.getItem("developerAuthToken")
      try { await axios.delete(`${apiBaseUrl}/developer/delete/story/${storyId}`, { headers: { Authorization: `Bearer ${token}` } }) }
      catch (error) { console.error("API delete failed:", error); return; }
      setStories(stories.filter(s => s._id !== storyId))
      try {
        const saved = JSON.parse(localStorage.getItem('createdStories') || '[]');
        localStorage.setItem('createdStories', JSON.stringify(saved.filter(s => s._id !== storyId)));
      } catch (err) { console.error("Error updating localStorage:", err); }
    } catch (err) { console.error("Error deleting story:", err); alert("Failed to delete story.") }
  }

  const handleEditStory = (story) => { setEditStoryId(story._id || story.id); setEditStory(story); }
  const handleCancelEdit = () => { setEditStoryId(null); setEditStory(null); }
  const handleEditStorySuccess = (updated) => { setStories(prev => prev.map(s => s._id === updated._id ? updated : s)); setEditStoryId(null); setEditStory(null); }
  const handleNewStorySuccess = (newStory) => { setStories(prev => [newStory, ...prev]); setShowForm(false); };
  const isVideo = (url) => url && (/\.(mp4|webm|ogg)$/i.test(url) || /\/video\/upload\//.test(url));

  return (
    <PageTransition locationKey={location.pathname}>
      <div className="cr-page">
        {/* Page Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em", color: "#6b7280", marginBottom: "3px" }}>Content</div>
            <div style={{ fontSize: "18px", fontWeight: 700, color: "#111827" }}>Spotlight Stories</div>
          </div>
          <button onClick={() => setShowForm(!showForm)} className={`cr-btn ${showForm ? "cr-btn-secondary" : "cr-btn-primary"}`}>
            {showForm ? "Cancel" : <><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="13" height="13"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> New Story</>}
          </button>
        </div>

        {/* New Story Form */}
        {showForm && (
          <div className="cr-panel">
            <div className="cr-panel-header"><span className="cr-panel-title">Post New Story</span></div>
            <div style={{ padding: "16px" }}><StoryForm onSubmitSuccess={handleNewStorySuccess} /></div>
          </div>
        )}

        {/* Stories Table */}
        <div className="cr-panel">
          <div className="cr-panel-header">
            <span className="cr-panel-title">Published Stories</span>
            {!loading && <span className="cr-badge cr-badge-amber">{stories.length} stories</span>}
          </div>

          {loading ? (
            <div style={{ padding: "32px", textAlign: "center", color: "#9ca3af", fontSize: "13px" }}>Loading...</div>
          ) : stories.length === 0 ? (
            <div style={{ padding: "48px", textAlign: "center", color: "#9ca3af" }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="32" height="32" style={{ margin: "0 auto 10px", display: "block", color: "#d1d5db" }}><circle cx="12" cy="12" r="9"/><path d="M12 8v4l3 3"/></svg>
              <div style={{ fontSize: "13px", fontWeight: 600 }}>No stories posted yet</div>
            </div>
          ) : (
            <table className="cr-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Body Preview</th>
                  <th style={{ width: "80px" }}>Media</th>
                  <th style={{ width: "110px" }}>Published</th>
                  <th style={{ width: "80px" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {stories.map(story => {
                  const sid = story._id || story.id;
                  if (editStoryId === sid) {
                    return (
                      <tr key={sid}>
                        <td colSpan={5} style={{ padding: "16px" }}>
                          <StoryForm
                            story={editStory}
                            editMode
                            onSubmitSuccess={handleEditStorySuccess}
                            onCancel={handleCancelEdit}
                          />
                        </td>
                      </tr>
                    );
                  }
                  const media = story.mediaUrl || story.media;
                  return (
                    <tr key={sid}>
                      <td style={{ fontWeight: 600, color: "#111827", maxWidth: "160px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{story.title}</td>
                      <td style={{ fontSize: "12px", color: "#6b7280", maxWidth: "240px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{story.storyBody || "—"}</td>
                      <td>
                        {media
                          ? isVideo(media) ? <span className="cr-badge cr-badge-purple">VIDEO</span> : <span className="cr-badge cr-badge-blue">IMAGE</span>
                          : <span className="cr-badge cr-badge-gray">NONE</span>}
                      </td>
                      <td style={{ fontSize: "11px", fontFamily: "'JetBrains Mono', monospace", color: "#9ca3af", whiteSpace: "nowrap" }}>
                        {story.createdAt ? new Date(story.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: "4px" }}>
                          <button onClick={() => handleEditStory(story)} className="cr-btn cr-btn-ghost" style={{ padding: "4px 6px" }} title="Edit">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="13" height="13"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                          </button>
                          <button onClick={() => handleDeleteStory(sid)} className="cr-btn cr-btn-ghost" style={{ padding: "4px 6px", color: "#9ca3af" }}
                            onMouseEnter={e => e.currentTarget.style.color = "#dc2626"}
                            onMouseLeave={e => e.currentTarget.style.color = "#9ca3af"} title="Delete">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="13" height="13"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </PageTransition>
  )
}

export default DeveloperStories

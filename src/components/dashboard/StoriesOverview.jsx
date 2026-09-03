import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from "../../apis/axios";

const StoriesOverview = () => {
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const developerRoute = import.meta.env.VITE_DEVELOPER_ROUTE;

  useEffect(() => {
    const fetchStories = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem("developerAuthToken");
        const res = await axios.get(`${import.meta.env.VITE_DEVELOPER_API_URL}/developer/stories`, { headers: { Authorization: `Bearer ${token}` } });
        let arr = Array.isArray(res.data) ? res.data : (res.data?.stories || []);
        setStories(arr.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5));
      } catch { setStories([]); }
      finally { setLoading(false); }
    };
    fetchStories();
  }, []);

  return (
    <div className="cr-panel">
      <div className="cr-panel-header">
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="2" width="14" height="14"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
          <span className="cr-panel-title">Recent Stories</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          {!loading && <span className="cr-badge cr-badge-amber">{stories.length} latest</span>}
          <Link to={`${developerRoute}/developer/dashboard/stories`} style={{ fontSize: "11px", fontWeight: 600, color: "#2563eb", textDecoration: "none" }}>Manage →</Link>
        </div>
      </div>

      <div style={{ padding: "0" }}>
        {loading ? (
          <div style={{ padding: "32px", textAlign: "center", color: "#9ca3af", fontSize: "13px" }}>Loading stories...</div>
        ) : stories.length === 0 ? (
          <div style={{ padding: "48px", textAlign: "center", color: "#9ca3af" }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="28" height="28" style={{ color: "#e5e7eb", margin: "0 auto 8px", display: "block" }}><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
            <div style={{ fontSize: "12px", fontWeight: 600 }}>No stories yet</div>
          </div>
        ) : (
          <table className="cr-table">
            <thead>
              <tr>
                <th>Title</th>
                <th style={{ width: "80px" }}>Media</th>
                <th style={{ width: "100px" }}>Published</th>
              </tr>
            </thead>
            <tbody>
              {stories.map(story => {
                const media = story.mediaUrl || story.coverImage;
                const isVideo = media && (/\.(mp4|webm|ogg)$/i.test(media) || story.mediaResourceType === 'video');
                return (
                  <tr key={story._id}>
                    <td>
                      <div style={{ fontSize: "12px", fontWeight: 600, color: "#111827", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "200px" }}>{story.title}</div>
                      {story.storyBody && (
                        <div style={{ fontSize: "11px", color: "#9ca3af", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "200px" }}>{story.storyBody}</div>
                      )}
                    </td>
                    <td>
                      {media
                        ? isVideo ? <span className="cr-badge cr-badge-purple">VIDEO</span> : <span className="cr-badge cr-badge-blue">IMAGE</span>
                        : <span className="cr-badge cr-badge-gray">NONE</span>}
                    </td>
                    <td style={{ fontSize: "11px", fontFamily: "'JetBrains Mono', monospace", color: "#9ca3af", whiteSpace: "nowrap" }}>
                      {story.createdAt ? new Date(story.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        {stories.length > 0 && (
          <div style={{ padding: "8px 12px", borderTop: "1px solid #f3f4f6", textAlign: "right" }}>
            <Link to={`${developerRoute}/developer/dashboard/stories`} style={{ fontSize: "11px", fontWeight: 600, color: "#2563eb", textDecoration: "none" }}>View all stories →</Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default StoriesOverview;
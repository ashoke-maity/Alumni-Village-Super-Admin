import React, { useState, useEffect } from "react";
import axios from "../../apis/axios";
import { FaTrash } from "react-icons/fa";
import { toast } from "react-toastify";

const API = import.meta.env.VITE_DEVELOPER_API_URL;
const TOKEN = () => localStorage.getItem("developerAuthToken");

export default function DeveloperPostControl() {
  const [jobs, setJobs] = useState([]);
  const [events, setEvents] = useState([]);
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [j, e, s] = await Promise.all([
        axios.get(`${API}/developer/jobs`, { headers: { Authorization: `Bearer ${TOKEN()}` } }),
        axios.get(`${API}/developer/events`, { headers: { Authorization: `Bearer ${TOKEN()}` } }),
        axios.get(`${API}/developer/stories`, { headers: { Authorization: `Bearer ${TOKEN()}` } })
      ]);
      setJobs(j.data?.jobs || j.data?.data || []);
      setEvents(e.data?.events || e.data?.data || []);
      setStories(s.data?.stories || s.data?.data || []);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load posts.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const deleteItem = async (type, id) => {
    if (!window.confirm(`Are you sure you want to delete this ${type}?`)) return;
    try {
      let endpoint = "";
      if (type === "job") endpoint = `/developer/jobs/${id}`;
      else if (type === "event") endpoint = `/developer/event/${id}`;
      else if (type === "story") endpoint = `/developer/delete/story/${id}`;
      
      const res = await axios.delete(`${API}${endpoint}`, { headers: { Authorization: `Bearer ${TOKEN()}` } });
      if (res.status === 200 || res.status === 201) {
        toast.success(`${type.charAt(0).toUpperCase() + type.slice(1)} deleted successfully.`);
        fetchData();
      } else {
        toast.error("Failed to delete.");
      }
    } catch (err) {
      console.error(err);
      toast.error("An error occurred during deletion.");
    }
  };

  if (loading) return <div style={{ padding:"20px" }}>Loading data...</div>;

  const Block = ({ title, data, type }) => (
    <div style={{ marginBottom:"30px", background:"#fff", padding:"15px", borderRadius:"8px", boxShadow:"0 1px 3px rgba(0,0,0,0.1)" }}>
      <h3 style={{ marginTop:0, borderBottom:"2px solid #f0f2f5", paddingBottom:"10px", color:"#1f2937" }}>{title} ({data.length})</h3>
      {data.length === 0 ? <p style={{ color:"#6b7280" }}>No posts found.</p> : (
        <div style={{ display:"grid", gap:"10px" }}>
          {data.map((item, i) => (
            <div key={item._id || i} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"10px", border:"1px solid #e5e7eb", borderRadius:"4px" }}>
              <div>
                <strong style={{ display:"block", color:"#374151" }}>{item.title || item.JobTitle || item.EventName || item.StoryTitle || "Untitled"}</strong>
                <span style={{ fontSize:"12px", color:"#6b7280" }}>
                  {item.company || item.Company || item.location || item.Location || (item.content ? item.content.substring(0,40) : "")}
                </span>
              </div>
              <button 
                onClick={() => deleteItem(type, item._id)}
                style={{ background:"#fee2e2", color:"#ef4444", border:"none", padding:"8px 12px", borderRadius:"4px", cursor:"pointer", display:"flex", alignItems:"center", gap:"5px" }}
              >
                <FaTrash size={12} /> Delete
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div style={{ padding:"20px", maxWidth:"900px", margin:"0 auto" }}>
      <h2 style={{ marginBottom:"20px", color:"#111827" }}>Admin Post Control</h2>
      <Block title="Jobs" data={jobs} type="job" />
      <Block title="Events" data={events} type="event" />
      <Block title="Spotlights" data={stories} type="story" />
    </div>
  );
}

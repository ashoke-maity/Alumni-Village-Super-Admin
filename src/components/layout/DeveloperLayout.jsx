import React, { useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';

const DeveloperLayout = () => {
    const { pathname } = useLocation();
    const navigate = useNavigate();
    const developerRoute = import.meta.env.VITE_DEVELOPER_ROUTE || "";
    const dashboardPath = `${developerRoute}/developer/dashboard`;
    const controlRoomPath = `${developerRoute}/developer/dashboard/control-room`;

    return (
        <main className="developer-layout bg-[#030810] min-h-screen flex relative">
            {/* Floating Top Toggle */}
            <div style={{
                position: "fixed",
                top: "16px",
                left: "50%",
                transform: "translateX(-50%)",
                zIndex: 1000,
                display: "flex",
                gap: "4px",
                background: "#070c18",
                padding: "4px",
                borderRadius: "4px",
                border: "1px solid #1a2540",
                boxShadow: "0 0 20px rgba(0,0,0,0.5)",
                fontFamily: "'JetBrains Mono', monospace"
            }}>
                <button
                    onClick={() => navigate(dashboardPath)}
                    style={{
                        padding: "6px 16px",
                        fontSize: "11px",
                        fontWeight: 700,
                        color: pathname === dashboardPath ? "#c9d6e3" : "#3d6070",
                        background: pathname === dashboardPath ? "#1a2540" : "transparent",
                        border: "none",
                        borderRadius: "2px",
                        cursor: "pointer",
                        letterSpacing: "0.1em",
                        transition: "all 0.2s"
                    }}
                >
                    DASHBOARD
                </button>
                <button
                    onClick={() => navigate(controlRoomPath)}
                    style={{
                        padding: "6px 16px",
                        fontSize: "11px",
                        fontWeight: 700,
                        color: pathname === controlRoomPath ? "#c9d6e3" : "#3d6070",
                        background: pathname === controlRoomPath ? "#1a2540" : "transparent",
                        border: "none",
                        borderRadius: "2px",
                        cursor: "pointer",
                        letterSpacing: "0.1em",
                        transition: "all 0.2s"
                    }}
                >
                    CONTROL ROOM
                </button>
            </div>

            <div className="flex-1 overflow-y-auto" style={{ height:"100vh" }}>
                <Outlet />
            </div>
        </main>
    );
};

export default DeveloperLayout;

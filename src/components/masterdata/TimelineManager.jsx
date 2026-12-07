
import React, { useEffect, useState } from "react";
import { apiFetch } from "../../api";

function TimelineManager() {
    const [timelines, setTimelines] = useState([]);

    const [timelineForm, setTimelineForm] = useState({
        name: "",
        description: "",
        status: "ACTIVE"
    });

    const [editTimeline, setEditTimeline] = useState(null);

    const loadTimelines = async () => {
        try {
            const res = await apiFetch("/api/master/timelines");
            const data = await res.json();

            if (!res.ok || !Array.isArray(data)) {
                console.error("Unable to load Timelines:", data);
                setTimelines([]);
                return;
            }

            setTimelines(data);
        } catch (err) {
            console.error("Unable to load Timelines:", err);
            alert("Unable to load Timelines.");
        }
    };

    useEffect(() => {
        loadTimelines();
    }, []);

    
const saveTimeline = async () => {
    const name = timelineForm.name.trim();

    // Validate required Timeline name
    if (!name) {
        alert("Timeline name is required.");
        return;
    }

    try {
        const res = await apiFetch("/api/master/timelines", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name,
                description: timelineForm.description.trim(),
                status: timelineForm.status
            })
        });

        const data = await res.json();

        // The backend rejects duplicate names
        if (!res.ok || !data.success) {
            alert(data.message || "Unable to add Timeline.");
            return;
        }

        alert(data.message || "Timeline added successfully.");

        // Refresh the Timeline table
        await loadTimelines();

        // Reset the form after a successful save
        setTimelineForm({
            name: "",
            description: "",
            status: "ACTIVE"
        });

    } catch (err) {
        console.error("Unable to add Timeline:", err);
        alert("Unable to add Timeline. Please try again.");
    }
};


const updateTimeline = async () => {
    if (!editTimeline) {
        return;
    }

    const name = timelineForm.name.trim();

    if (!name) {
        alert("Timeline name is required.");
        return;
    }

    try {
        const res = await apiFetch(
            `/api/master/timelines/${editTimeline.id}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name,
                    description: timelineForm.description.trim(),
                    status: timelineForm.status
                })
            }
        );

        const data = await res.json();

        if (!res.ok || !data.success) {
            alert(data.message || "Unable to update Timeline.");
            return;
        }

        alert(data.message || "Timeline updated successfully.");

        await loadTimelines();

        setEditTimeline(null);

        setTimelineForm({
            name: "",
            description: "",
            status: "ACTIVE"
        });
    } catch (err) {
        console.error("Unable to update Timeline:", err);
        alert("Unable to update Timeline. Please try again.");
    }
};


    const handleEdit = (timeline) => {
        setEditTimeline(timeline);

        setTimelineForm({
            name: timeline.name || "",
            description: timeline.description || "",
            status: timeline.status || "ACTIVE"
        });
    };

    const handleCancelEdit = () => {
        setEditTimeline(null);

        setTimelineForm({
            name: "",
            description: "",
            status: "ACTIVE"
        });
    };

    return (
        <div>
            <h2>Timeline Management</h2>

            {/* TIMELINE FORM */}
            <div
                style={{
                    marginBottom: 20,
                    padding: 20,
                    border: "1px solid #ddd",
                    borderRadius: 8
                }}
            >
                <h3>
                    {editTimeline ? "Edit Timeline" : "Add Timeline"}
                </h3>

                <div
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 10,
                        maxWidth: 600
                    }}
                >
                    <input
                        type="text"
                        placeholder="Timeline Name"
                        value={timelineForm.name}
                        onChange={(e) =>
                            setTimelineForm({
                                ...timelineForm,
                                name: e.target.value
                            })
                        }
                    />

                    <textarea
                        placeholder="Description"
                        value={timelineForm.description}
                        onChange={(e) =>
                            setTimelineForm({
                                ...timelineForm,
                                description: e.target.value
                            })
                        }
                        rows={4}
                    />

                    <select
                        value={timelineForm.status}
                        onChange={(e) =>
                            setTimelineForm({
                                ...timelineForm,
                                status: e.target.value
                            })
                        }
                    >
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="INACTIVE">INACTIVE</option>
                    </select>

                    <div>
                        
                   <button
                    type="button"
                    onClick={editTimeline ? updateTimeline : saveTimeline}
                   >
                   {editTimeline ? "Update Timeline" : "Save Timeline"}
                   </button>


                        {editTimeline && (
                            <button
                                type="button"
                                onClick={handleCancelEdit}
                                style={{
                                    marginLeft: 10,
                                    padding: "8px 16px",
                                    border: "1px solid #999",
                                    borderRadius: 6,
                                    background: "#fff",
                                    cursor: "pointer"
                                }}
                            >
                                Cancel Edit
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* TIMELINE TABLE */}
            <div
                style={{
                    marginTop: 20,
                    overflowX: "auto"
                }}
            >
                <h3>Timeline List</h3>

                <table
                    style={{
                        width: "100%",
                        borderCollapse: "collapse",
                        background: "#fff"
                    }}
                >
                    <thead>
                        <tr>
                            <th style={{ padding: 10, textAlign: "left" }}>ID</th>
                            <th style={{ padding: 10, textAlign: "left" }}>Timeline</th>
                            <th style={{ padding: 10, textAlign: "left" }}>Description</th>
                            <th style={{ padding: 10, textAlign: "left" }}>Status</th>
                            <th style={{ padding: 10, textAlign: "left" }}>Actions</th>
                        </tr>
                    </thead>

                    <tbody>
                        {timelines.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={5}
                                    style={{
                                        padding: 15,
                                        textAlign: "center"
                                    }}
                                >
                                    No Timelines found.
                                </td>
                            </tr>
                        ) : (
                            timelines.map((timeline) => (
                                <tr key={timeline.id}>
                                    <td style={{ padding: 10 }}>
                                        {timeline.id}
                                    </td>

                                    <td style={{ padding: 10 }}>
                                        {timeline.name}
                                    </td>

                                    <td style={{ padding: 10 }}>
                                        {timeline.description || "—"}
                                    </td>

                                    <td style={{ padding: 10 }}>
                                        {timeline.status}
                                    </td>

                                    <td style={{ padding: 10 }}>
                                        <button
                                            type="button"
                                            onClick={() => handleEdit(timeline)}
                                            style={{
                                                padding: "6px 12px",
                                                border: "1px solid #ccc",
                                                borderRadius: 5,
                                                cursor: "pointer"
                                            }}
                                        >
                                            Edit
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default TimelineManager;

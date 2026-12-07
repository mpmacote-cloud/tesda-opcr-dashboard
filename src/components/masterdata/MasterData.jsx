import OperatingUnitManager from "./OperatingUnitManager";
import React, { useState } from "react";
import FocalshipManager from "./FocalshipManager";
import PAPManager from "./PAPManager";
import KPIManager from "./KPIManager";
import TimelineManager from "./TimelineManager";

function MasterData() {

const [activeModule, setActiveModule] = useState("operatingUnits");

    const tabStyle = (active) => ({
        padding: "10px 18px",
        border: "none",
        borderRadius: "6px",
        cursor: "pointer",
        fontWeight: "bold",
        background: active ? "#1976d2" : "#e0e0e0",
        color: active ? "#fff" : "#333"
    });

    return (

        <div>

            <h2 style={{ marginBottom: 5 }}>
                Master Data
            </h2>

            <p style={{ color: "#666" }}>
                Manage all TBPMIS master records.
            </p>

            <div
                style={{
                    display: "flex",
                    gap: 10,
                    flexWrap: "wrap",
                    marginTop: 20,
                    marginBottom: 25
                }}
            >

                <button
                    style={tabStyle(activeModule === "operatingUnits")}
                    onClick={() => setActiveModule("operatingUnits")}
                >
                    Operating Units
                </button>

                <button
                    style={tabStyle(activeModule === "focalships")}
                    onClick={() => setActiveModule("focalships")}
                >
                    Focalships
                </button>

               <button
                style={tabStyle(activeModule === "paps")}
                onClick={() => setActiveModule("paps")}
                >
                 PAP
                </button>

                <button
                 style={tabStyle(activeModule === "kpis")}
                 onClick={() => setActiveModule("kpis")}
                >
                 KPI
                </button>

                
<button
    style={tabStyle(activeModule === "timelines")}
    onClick={() => setActiveModule("timelines")}
>
    Timeline
</button>


            </div>

            <hr />
{activeModule === "operatingUnits" && (

  <OperatingUnitManager />

)}

{activeModule === "focalships" && (
  <FocalshipManager />
)}

{activeModule === "timelines" && (
    <TimelineManager />
)}

{activeModule === "paps" && (
    <PAPManager />
)}

{activeModule === "kpis" && (
    <KPIManager />
)}
        </div>

    );

}

export default MasterData;
import MasterData from "./components/masterdata/MasterData";

import { buttonStyles } from "./styles/buttonStyles";

import ChartsSection from "./components/charts/ChartsSection";

import AnalyticsSection from "./components/charts/AnalyticsSection";

//import KPIPerformanceChart from "./components/charts/KPIPerformanceChart";

import OperatingUnitPerformanceChart from "./components/charts/OperatingUnitPerformanceChart";

import DashboardOverview from "./components/dashboard/DashboardOverview";

import { ResponsiveContainer } from "recharts";

// React
import React, { useState, useEffect, useRef } from "react";

// API
import { apiFetch } from "./api";

// Export
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

import {
    getAverageKPIPerformance,
    getOverallAccomplishment
} from "./utils/performanceUtils";


function OPCRDashboard({
    role,
    operatingUnit,
    focalship,
    activeTab,
    setActiveTab
}) {


console.log("Logged in Operating Unit:", operatingUnit);
  const chartRef = useRef(null);
  const kpiInputRef = useRef(null);
  const PIE_COLORS = ["#4caf50", "#e0e0e0"];

/* ===========================
   OPCR DATA
=========================== */

 const [opcrData, setOpcrData] = useState([]);
 const [timelines, setTimelines] = useState([]);
const [paps, setPaps] = useState([]);
const [kpis, setKpis] = useState([]);

 const [formData, setFormData] = useState({
  year: new Date().getFullYear(),
  operatingUnit: "",
  pap: "",
  kpi: "",
  target: 0,
  accomplishment: 0,
  timeline: "",
  focalPerson: ""
});
  const [editId, setEditId] = useState(null);
 
/* ===========================
   FILTERS
=========================== */

  const [filterOperatingUnit, setFilterOperatingUnit] = useState("");
  const [filterPap, setFilterPap] = useState("");
  const [filterKpi, setFilterKpi] = useState("");
  const [filterFocal, setFilterFocal] = useState("");
  const [filterYear, setFilterYear] = useState("");
  const [filterTimeline, setFilterTimeline] = useState("");

/* ===========================
   USER MANAGEMENT
=========================== */

const [users, setUsers] = useState([]);
const [newUser, setNewUser] = useState({
  username: "",
  password: "",
  role: "user",
  operatingUnit: "",
  focalship: ""
});

  const [editUserIndex, setEditUserIndex] = useState(null);
  const [editUserData, setEditUserData] = useState({
  id: "",
  username: "",
  password: "",
  role: "user",
  operatingUnit: "",
  focalship: ""
});

/* ===========================
   MASTER DATA
=========================== */

const [operatingUnits, setOperatingUnits] = useState([]);
const [focalships, setFocalships] = useState([]);

const [editOperatingUnit, setEditOperatingUnit] = useState(null);

const [operatingUnitForm, setOperatingUnitForm] = useState({
    code: "",
    name: "",
    status: "ACTIVE"
    });

    /* ===========================
   MASTER DATA TABS
=========================== */

const loadUsers = () => {
  apiFetch("/api/users")
    .then(res => res.json())
    .then(data => {

      if (Array.isArray(data)) {
        console.log("Loaded users:", data.length);
        setUsers(data);
      } else {
        console.warn("Invalid users response:", data);
        setUsers([]);
      }

    })
    .catch(err => {
      console.error("Failed to load users:", err);
      setUsers([]);
    });
};

// ===================== INITIAL LOAD =====================
useEffect(() => {

    const initialize = async () => {

        try {

            // Load OPCR records
            const res = await apiFetch("/api/opcr");
            const data = await res.json();

            if (Array.isArray(data)) {
                console.log("Loaded OPCR:", data.length);
                setOpcrData(data);
            } else {
                setOpcrData([]);
            }

            // Load users
            await loadUsers();

            // Load Operating Units
            await loadOperatingUnits();

            // Load Focalships
            await loadFocalships();

            // Load Timelines
            await loadTimelines();

            // Load PAPs
            await loadPaps();

           // Load KPIs
           await loadKpis();

        } catch (err) {

            console.error(err);

        }

    };

    initialize();

}, []);




const loadOperatingUnits = async () => {
  try {
    const res = await apiFetch("/api/master/operating-units");
    const data = await res.json();

    console.log("OPERATING UNITS API RESPONSE:", data);

    if (!res.ok) {
      console.error(
        "Operating Units API error:",
        data
      );
      setOperatingUnits([]);
      return;
    }

    if (!Array.isArray(data)) {
      console.error(
        "Expected an array of Operating Units, received:",
        data
      );
      setOperatingUnits([]);
      return;
    }

    setOperatingUnits(data);

  } catch (err) {
    console.error("Unable to load Operating Units", err);
    setOperatingUnits([]);
  }
};


const toggleOperatingUnitStatus = async (unit) => {
    try {

        const newStatus =
            unit.status === "ACTIVE"
                ? "INACTIVE"
                : "ACTIVE";

        const res = await apiFetch(
            `/api/master/operating-units/${unit.id}/status`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    status: newStatus
                })
            }
        );

        const data = await res.json();

        if (data.success) {

            await loadOperatingUnits();

        } else {

            alert(data.message);

        }

    } catch (err) {

        console.error(err);
        alert("Unable to update Operating Unit status.");

    }
};

const saveOperatingUnit = async () => {

    try {

        if (
            !operatingUnitForm.code.trim() ||
            !operatingUnitForm.name.trim()
        ) {

            alert("Please complete all required fields.");
            return;

        }

        let res;

        if (editOperatingUnit === null) {

            // ADD

            res = await apiFetch(
                "/api/master/operating-units",
                {
                    method: "POST",
                    body: JSON.stringify(operatingUnitForm)
                }
            );

        } else {

            // EDIT

            res = await apiFetch(
                `/api/master/operating-units/${editOperatingUnit}`,
                {
                    method: "PUT",
                    body: JSON.stringify(operatingUnitForm)
                }
            );

        }

        const data = await res.json();

        if (!data.success) {

            alert(data.message);
            return;

        }

        await loadOperatingUnits();

        setOperatingUnitForm({
            code: "",
            name: "",
            status: "ACTIVE"
        });

        setEditOperatingUnit(null);

    } catch (err) {

        console.error(err);

        alert("Unable to save Operating Unit.");

    }

};

const cancelOperatingUnit = () => {

    setEditOperatingUnit(null);

    setOperatingUnitForm({
        code: "",
        name: "",
        status: "ACTIVE"
    });

};


const loadFocalships = async () => {
  try {
    const res = await apiFetch("/api/master/focalships");
    const data = await res.json();

    console.log("FOCALSHIPS API RESPONSE:", data);

    if (!res.ok || !Array.isArray(data)) {
      console.error(
        "Invalid Focalships API response:",
        data
      );
      setFocalships([]);
      return;
    }

    setFocalships(data);

  } catch (err) {
    console.error("Unable to load Focalships", err);
    setFocalships([]);
  }
};

/*---------*/
const loadTimelines = async () => {
    try {
        const res = await apiFetch("/api/master/timelines");
        const data = await res.json();

        console.log("TIMELINES API RESPONSE:", data);

        if (!res.ok || !Array.isArray(data)) {
            console.error("Invalid Timelines API response:", data);
            setTimelines([]);
            return;
        }

        setTimelines(data);

    } catch (err) {
        console.error("Unable to load Timelines:", err);
        setTimelines([]);
    }
};


const loadPaps = async () => {
    try {
        const res = await apiFetch("/api/master/paps");
        const data = await res.json();

        console.log("PAPS API RESPONSE:", data);

        if (!res.ok || !Array.isArray(data)) {
            console.error("Invalid PAPs API response:", data);
            setPaps([]);
            return;
        }

        setPaps(data);

    } catch (err) {
        console.error("Unable to load PAPs:", err);
        setPaps([]);
    }
};



const loadKpis = async () => {
    try {
        const res = await apiFetch("/api/master/kpis");
        const data = await res.json();

        console.log("KPIS API RESPONSE:", data);

        if (!res.ok || !Array.isArray(data)) {
            console.error("Invalid KPIs API response:", data);
            setKpis([]);
            return;
        }

        setKpis(data);

    } catch (err) {
        console.error("Unable to load KPIs:", err);
        setKpis([]);
    }
};

/*----------*/


  useEffect(() => localStorage.setItem("opcrData", JSON.stringify(opcrData)), [opcrData]);
 
  useEffect(() => {

  if (!filterFocal) {
    return;
  }

  const selectedOperatingUnit = operatingUnits.find(
    unit => unit.name === filterOperatingUnit
  );

  // If "All Operating Units" is selected,
  // keep the current Focal Person selection.
  if (!selectedOperatingUnit) {
    return;
  }

  const selectedFocalship = focalships.find(
    focalship => focalship.shortName === filterFocal
  );

  if (!selectedFocalship) {
    setFilterFocal("");
    return;
  }

  const stillValid =
    selectedFocalship.operatingUnitIds.includes(
      selectedOperatingUnit.id
    );

  if (!stillValid) {
    setFilterFocal("");
  }

}, [
  filterOperatingUnit,
  filterFocal,
  operatingUnits,
  focalships
]);


useEffect(() => {

  if (!filterKpi) {
    return;
  }

  const validKpis = new Set(
    opcrData
      .filter(d => {
        if (!filterOperatingUnit) {
          return true;
        }

        return d.operatingUnit === filterOperatingUnit;
      })
      .filter(d => {
        if (!filterFocal) {
          return true;
        }

        return d.focalPerson === filterFocal;
      })
      .filter(d => {
        if (!filterPap) {
          return true;
        }

        return d.pap === filterPap;
      })
      .map(d => d.kpi)
      .filter(Boolean)
  );

  if (!validKpis.has(filterKpi)) {
    setFilterKpi("");
  }

}, [
  filterOperatingUnit,
  filterFocal,
  filterPap,
  filterKpi,
  opcrData
]);

useEffect(() => {

  if (!filterPap) {
    return;
  }

  const validPaps = new Set(
    opcrData
      .filter(d => {
        if (!filterOperatingUnit) {
          return true;
        }

        return d.operatingUnit === filterOperatingUnit;
      })
      .filter(d => {
        if (!filterFocal) {
          return true;
        }

        return d.focalPerson === filterFocal;
      })
      .map(d => d.pap)
      .filter(Boolean)
  );

  if (!validPaps.has(filterPap)) {
    setFilterPap("");
  }

}, [
  filterOperatingUnit,
  filterFocal,
  filterPap,
  opcrData
]);
  /* ===================== HANDLERS ===================== */

const handleChange = e => {
  const { name, value, type } = e.target;

  const updatedValue =
    type === "number" ? Number(value) : value;

  setFormData(prev => {
    const updated = {
      ...prev,
      [name]: updatedValue
    };

    if (name === "pap") {
      updated.kpi = "";
    }

    if (name === "focalPerson") {
      updated.pap = "";
      updated.kpi = "";
    }

    return updated;
  });
};

const handleSubmit = async (e) => {
  e.preventDefault();

  const payload = {
    ...formData,
    year: Number(formData.year)
  };

  // For Administrator, always use their assigned Operating Unit
  if (role === "administrator") {
    payload.operatingUnit = operatingUnit;
  }

  try {
    let response;

    if (editId) {
      response = await apiFetch(`/api/opcr/${editId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });
    } else {
      response = await apiFetch("/api/opcr", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });
    }

    const result = await response.json();

    // Show the actual backend error
    if (!response.ok || result.success === false) {
      throw new Error(
        result.message || "Unable to save KPI."
      );
    }

    // Reload data from MySQL
    const res = await apiFetch("/api/opcr");
    const data = await res.json();

    setOpcrData(data);

    setFormData({
      year: new Date().getFullYear(),
      operatingUnit:
        role === "administrator" ? operatingUnit : "",
      pap: "",
      kpi: "",
      target: 0,
      accomplishment: 0,
      timeline: "",
      focalPerson: ""
    });

    setEditId(null);

  } catch (err) {
    console.error(err);
    alert(err.message || "Unable to save KPI.");
  }
};
const handleEdit = id => {
  const item = opcrData.find(d => d.id === id);
  setFormData(item);
  setEditId(id);
  setTimeout(() => kpiInputRef.current?.focus(), 100);
};

const handleDelete = async (id) => {

  if (!window.confirm("Delete KPI?")) return;

  try {

   await apiFetch(`/api/opcr/${id}`, {
  method: "DELETE"
});

    // Reload latest data from MySQL
    const res = await apiFetch("/api/opcr");
    const data = await res.json();

    setOpcrData(data);

  } catch (err) {
    console.error(err);
    alert("Unable to delete KPI.");
  }

};
  /* ===================== FILTERED DATA ===================== */
  const filteredData = opcrData.filter(d =>
  (!filterYear || Number(d.year) === Number(filterYear)) &&
  (!filterOperatingUnit || d.operatingUnit === filterOperatingUnit) &&
  (!filterPap || d.pap === filterPap) &&
  (!filterKpi || d.kpi === filterKpi) &&
  (!filterFocal || d.focalPerson === filterFocal) &&
  (!filterTimeline || d.timeline === filterTimeline)
);
  /* ===================== CHART DATA ===================== */

  // KPI Target vs Accomplishment
// Based on filtered records.
// Actual accomplishment is NOT capped for display.

const kpiChartData = Object.values(
  filteredData.reduce((acc, record) => {

    const kpi = record.kpi;

    if (!kpi) return acc;

    if (!acc[kpi]) {
      acc[kpi] = {
        name: kpi,
        Target: 0,
        Accomplishment: 0
      };
    }

    acc[kpi].Target += Number(record.target || 0);

    acc[kpi].Accomplishment += Number(
      record.accomplishment || 0
    );

    return acc;

  }, {})
);

// Yearly Performance Rating (%)
// Based on ALL records and NOT affected by dashboard filters.

const yearlyPerformanceData = Object.values(
  opcrData.reduce((acc, record) => {

    const year = record.year;

    if (!year) return acc;

    if (!acc[year]) {
      acc[year] = [];
    }

    acc[year].push(record);

    return acc;

  }, {})
).map((records) => {

  const year = records[0].year;

  const yearlyRating =
    getOverallAccomplishment(records);

  return {
    year,
    rating: Number(
      (yearlyRating * 100).toFixed(1)
    )
  };

});

  // PAP Performance Rating (%)
// Based on filtered records.
// Each KPI accomplishment is capped at its own target.
// KPIs with target <= 0 are excluded from performance calculation.

const papPerformanceData = Object.values(
  filteredData.reduce((acc, record) => {

    const pap = record.pap;

    if (!pap) return acc;

    if (!acc[pap]) {
      acc[pap] = [];
    }

    acc[pap].push(record);

    return acc;

  }, {})
).map((records) => {

  const pap = records[0].pap;

  const performance =
    getOverallAccomplishment(records);

  return {
    pap,
    rating: Number(
      (performance * 100).toFixed(1)
    )
  };

}).sort((a, b) => b.rating - a.rating);

  // Focal Person Performance Rating (%)
// Based on filtered records.
// Each KPI accomplishment is capped at its target.

const focalPerformanceData = Object.values(
  filteredData.reduce((acc, record) => {

    const focalPerson = record.focalPerson;

    if (!focalPerson) return acc;

    if (!acc[focalPerson]) {
      acc[focalPerson] = [];
    }

    acc[focalPerson].push(record);

    return acc;

  }, {})
).map((records) => {

  const focalPerson = records[0].focalPerson;

  const performance =
    getOverallAccomplishment(records);

  return {
    name: focalPerson,
    rating: Number(
      (performance * 100).toFixed(1)
    )
  };

}).sort((a, b) => b.rating - a.rating);

// Operating Unit Performance (%)
// Based on filtered records.
// Each KPI accomplishment is capped at its target.

const operatingUnitPerformanceData = Object.values(
  filteredData.reduce((acc, record) => {

    const unit = record.operatingUnit;

    if (!unit) return acc;

    if (!acc[unit]) {
      acc[unit] = [];
    }

    acc[unit].push(record);

    return acc;

  }, {})
).map((records) => {

  const unit = records[0].operatingUnit;

  const performance =
    getOverallAccomplishment(records);

  return {
    unit,
    rating: Number(
      (performance * 100).toFixed(1)
    )
  };

}).sort((a, b) => b.rating - a.rating);
// Yearly Overall Accomplishment (%)
const totalRating =
    getOverallAccomplishment(filteredData);

const yearlyOverallData = [
  { name: "Accomplished", value: Number((totalRating * 100).toFixed(1)) },
  { name: "Remaining", value: Number((100 - totalRating * 100).toFixed(1)) }
];

// TOP 10 LOWEST PERFORMING KPIs
const lowestPerformingKPIs = [...filteredData]
  .map(d => ({
    ...d,
    rating: d.target
      ? Number(
          (Math.min(d.accomplishment / d.target, 1) * 100).toFixed(1)
        )
      : 0
  }))
  .filter(d => d.rating < 100) // Exclude fully accomplished KPIs
  .sort((a, b) => a.rating - b.rating)
  .slice(0, 10);
  

  // TOP 5 BEST PERFORMING KPIs
const topBestKPIs = [...filteredData]
  .map(d => ({
    ...d,
    rating: d.target
      ? Number(
          (Math.min(d.accomplishment / d.target, 1) * 100).toFixed(1)
        )
      : 0
  }))
  .filter(d => d.rating > 0)
  .sort((a, b) => {
    if (b.rating !== a.rating) {
      return b.rating - a.rating;
    }
    return b.accomplishment - a.accomplishment;
  })
  .slice(0, 5);

  /* ===================== EXPORT ===================== */
  const exportChartToPDF = () => {
    html2canvas(chartRef.current).then(canvas => {
      const pdf = new jsPDF();
      const img = canvas.toDataURL("image/png");
      pdf.addImage(img, "PNG", 0, 0, 210, 120);
      pdf.save("OPCR_Charts.pdf");
    });
  };

  /* ===================== UI ===================== */
  const getRatingColor = (value) => {
  if (value <= 50) return "#f44336";      // Red
  if (value <= 74) return "#ffc107";      // Yellow
  return "#4caf50";                       // Green
};

const getPerformanceColor = (value) => {
  if (value <= 50) return "#E30613";     // Red
  if (value <= 74) return "#FFC107";     // Yellow
  return "#28A745";                      // Green
};

/* ===================== EXECUTIVE STATUS ===================== */

// Total KPI Records
const totalKPIs = filteredData.length;

// Completed KPIs
// Accomplishment is equal to or greater than the target
const completedKPIs = filteredData.filter(
  d => Number(d.accomplishment) >= Number(d.target)
).length;

// Ongoing KPIs
// Accomplishment is greater than zero but less than the target
const ongoingKPIs = filteredData.filter(
  d =>
    Number(d.accomplishment) > 0 &&
    Number(d.accomplishment) < Number(d.target)
).length;

// Delayed / Not Started KPIs
// Accomplishment is zero, null, undefined, or empty
const delayedKPIs = filteredData.filter(d => {
  const accomplishment = Number(d.accomplishment || 0);
  return accomplishment <= 0;
}).length;

const overallRating = Number(
  (
    getAverageKPIPerformance(filteredData) * 100
  ).toFixed(1)
);

return (

  <div style={container}>

    {activeTab === "opcr" && (
      <>

    {/* TESDA EXECUTIVE HEADER */}
<div
  style={{
    background: "linear-gradient(135deg,#0038A8,#0057D9)",
    color: "#fff",
    padding: "20px",
    borderRadius: 12,
    marginBottom: 15,
    boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
    textAlign: "center"
  }}
>
  <h1
    style={{
      margin: 0,
      fontSize: 28,
      fontWeight: "bold",
      lineHeight: 1.2
    }}
  >
    TESDA Region 10 Performance Management Information System (TBPMIS)
  </h1>

  <div
    style={{
      marginTop: 2,
      fontSize: 15,
      fontWeight: 500
    }}
  >
    Executive Monitoring Dashboard
  </div>

  <div
    style={{
      marginTop: 2,
      fontSize: 13,
      opacity: 0.95
    }}
  >
    Office Performance Commitment and Review Monitoring System
  </div>

  <div
    style={{
      marginTop: 4,
      fontSize: 13
    }}
  >
    Reporting Year: <strong>{filterYear || "All Years"}</strong>
  </div>
</div>

          {/* FILTERS */}
        <div
  style={{
    background: "#fff",
    borderRadius: 10,
    padding: 20,
    marginBottom: 20,
    boxShadow: "0 2px 6px rgba(0,0,0,0.08)"
  }}
>
  <h3
    style={{
      marginTop: 0,
      marginBottom: 15,
      color: "#0038A8",
      fontWeight: "bold",
      borderLeft: "5px solid #0038A8",
      paddingLeft: 10
    }}
  >
    Dashboard Filters
  </h3>

  <div style={filterRow}>


           <select value={filterYear} onChange={e => setFilterYear(e.target.value)} 
           style={filterStyle}
           >
            <option value="">All Years</option>
              {[...new Set(opcrData.map(d => Number(d.year)))]
               .sort((a, b) => a - b)
               .map(y => (
            <option key={y} value={y}>{y}</option>
            ))}
          </select>

<select
  value={filterOperatingUnit}
  onChange={(e) => setFilterOperatingUnit(e.target.value)}
  style={filterStyle}
>
  <option value="">All Operating Units</option>

  {operatingUnits
    .filter(unit => unit.status === "ACTIVE")
    .map(unit => (
      <option
        key={unit.id}
        value={unit.name}
      >
        {unit.name}
      </option>
    ))}
</select>

<select
  value={filterPap}
  onChange={e => setFilterPap(e.target.value)}
  style={filterStyle}
>
  <option value="">All PAPs</option>

  {[...new Set(
    opcrData
      .filter(d => {
        if (!filterFocal) {
          return true;
        }

        return d.focalPerson === filterFocal;
      })
      .filter(d => {
        if (!filterOperatingUnit) {
          return true;
        }

        return d.operatingUnit === filterOperatingUnit;
      })
      .map(d => d.pap)
  )]
    .filter(Boolean)
    .map(p => (
      <option
        key={p}
        value={p}
        title={p}
      >
        {p}
      </option>
    ))}
</select>

  <select
  value={filterKpi}
  onChange={e => setFilterKpi(e.target.value)}
  style={filterStyle}
>
  <option value="">All KPIs</option>

  {[...new Set(
    opcrData
      .filter(d => {
        if (!filterOperatingUnit) {
          return true;
        }

        return d.operatingUnit === filterOperatingUnit;
      })
      .filter(d => {
        if (!filterFocal) {
          return true;
        }

        return d.focalPerson === filterFocal;
      })
      .filter(d => {
        if (!filterPap) {
          return true;
        }

        return d.pap === filterPap;
      })
      .map(d => d.kpi)
  )]
    .filter(Boolean)
    .map(k => (
      <option
        key={k}
        value={k}
        title={k}
      >
        {k}
      </option>
    ))}
</select>

  <select
  value={filterFocal}
  onChange={e => setFilterFocal(e.target.value)}
  style={filterStyle}
>
  <option value="">All Focal Person</option>

  {focalships
    .filter(focalship => focalship.status === "ACTIVE")
    .filter(focalship => {
      if (!filterOperatingUnit) {
        return true;
      }

      const selectedOperatingUnit = operatingUnits.find(
        unit => unit.name === filterOperatingUnit
      );

      if (!selectedOperatingUnit) {
        return false;
      }

      return focalship.operatingUnitIds.includes(
        selectedOperatingUnit.id
      );
    })
    .map(focalship => (
      <option
        key={focalship.id}
        value={focalship.shortName}
      >
        {focalship.shortName}
      </option>
    ))}
</select>

<select
  value={filterTimeline}
  onChange={e => setFilterTimeline(e.target.value)}
  style={filterStyle}
>
  <option value="">All Timelines</option>

  {[...new Set(opcrData.map(d => d.timeline))]
    .filter(Boolean)
    .map(t => (
      <option key={t} value={t}>
        {t}
      </option>
  ))}
</select>

            <button
  style={{
    background: "#E30613",
    color: "#fff",
    border: "none",
    borderRadius: 6,
    padding: "10px 14px",
    cursor: "pointer",
    fontWeight: "bold"
  }}
  onClick={() => {
              setFilterYear("");
setFilterOperatingUnit("");
setFilterPap("");
setFilterKpi("");
setFilterFocal("");
setFilterTimeline(""); }}>
              Clear Filters
            </button>
          </div>
</div>

<DashboardOverview
  totalKPIs={totalKPIs}
  completedKPIs={completedKPIs}
  ongoingKPIs={ongoingKPIs}
  delayedKPIs={delayedKPIs}
  overallRating={overallRating}
  SummaryCard={SummaryCard}
/>

<OperatingUnitPerformanceChart
  operatingUnitPerformanceData={operatingUnitPerformanceData}
  getRatingColor={getRatingColor}
  ChartBox={ChartBox}
  LegendItem={LegendItem}
/>

  <AnalyticsSection
  yearlyOverallData={yearlyOverallData}
  PIE_COLORS={PIE_COLORS}
  focalPerformanceData={focalPerformanceData}
  getRatingColor={getRatingColor}
  ChartBox={ChartBox}
  LegendItem={LegendItem}
/>

<ChartsSection
  chartRef={chartRef}
  kpiChartData={kpiChartData}
  papPerformanceData={papPerformanceData}
  yearlyPerformanceData={yearlyPerformanceData}
  getRatingColor={getRatingColor}
  ChartBox={ChartBox}
  LegendItem={LegendItem}
/>

          <button onClick={exportChartToPDF} style={btn}>Export Charts PDF</button>


<h3
  style={{
    marginTop: 25,
    marginBottom: 10,
    color: "#E30613",
    fontWeight: "bold"
  }}
>

  🔻 TOP 10 KPIs REQUIRING MANAGEMENT ATTENTION
</h3>
<div
  style={{
    background: "#fff",
    borderRadius: 10,
    padding: 15,
    marginBottom: 25,
    boxShadow: "0 2px 6px rgba(0,0,0,0.1)",
    overflowX: "auto",
    WebkitOverflowScrolling: "touch"
  }}
>
  <table
  width="100%"
  cellPadding="8"
  style={{
    minWidth: "900px",
    borderCollapse: "collapse"
  }}
>
    <thead>
      <tr>
        <th>Rank</th>
        <th>Operating Unit</th>
        <th>PAP</th>
        <th>KPI</th>
        <th>Rating</th>
      </tr>
    </thead>

    <tbody>
      {lowestPerformingKPIs.map((kpi, index) => (
        <tr key={kpi.id}>
          <td>{index + 1}</td>
          <td>{kpi.operatingUnit}</td>
          <td>{kpi.pap}</td>
          <td>{kpi.kpi}</td>

          <td
            style={{
              fontWeight: "bold",
              color:
                kpi.rating <= 50
                  ? "#f44336"
                  : kpi.rating <= 74
                  ? "#ffc107"
                  : "#4caf50"
            }}
          >
            {kpi.rating}%
          </td>
        </tr>
      ))}
    </tbody>
  </table>
</div>


<h3
  style={{
    marginBottom: 12,
    marginTop: 20,
    color: "#4caf50",
    fontWeight: "bold",
    borderLeft: "5px solid #4caf50",
    paddingLeft: 10
  }}
>
  🏆 TOP 5 BEST PERFORMING KPIs
</h3>

<div
  style={{
    background: "#fff",
    borderRadius: 10,
    padding: 15,
    marginBottom: 25,
    boxShadow: "0 2px 6px rgba(0,0,0,0.1)",
    overflowX: "auto",
    WebkitOverflowScrolling: "touch"
  }}
>
  <table
  width="100%"
  cellPadding="8"
  style={{
    minWidth: "900px",
    borderCollapse: "collapse"
  }}
>
    <thead>
      <tr>
        <th>Rank</th>
        <th>Operating Unit</th>
        <th>PAP</th>
        <th>KPI</th>
        <th>Rating</th>
      </tr>
    </thead>

    <tbody>
      {topBestKPIs.map((kpi, index) => (
        <tr key={kpi.id}>
          <td>{index + 1}</td>
          <td>{kpi.operatingUnit}</td>
          <td>{kpi.pap}</td>
          <td>{kpi.kpi}</td>
          <td
            style={{
              fontWeight: "bold",
              color: "#4caf50"
            }}
          >
            {kpi.rating}%
          </td>
        </tr>
      ))}
    </tbody>
  </table>
</div>


<h3
  style={{
    marginTop: 20,
    marginBottom: 5,
    color: "#0038A8",
    fontWeight: "bold",
    borderLeft: "5px solid #0038A8",
    paddingLeft: 10
  }}
>
  KPI Detailed Performance Monitoring
</h3>
          {/* TABLE */}
        <div
  style={{
    ...box,
    marginTop: 0,
    overflowX: "auto",
    WebkitOverflowScrolling: "touch"
  }}
>
  <table
  width="100%"
  border="1"
  cellPadding="8"
  style={{
    minWidth: "1200px",
    borderCollapse: "collapse"
  }}
>
              <thead>
                <tr>
                  <th>Year</th><th>Operating Unit</th><th>PAP</th><th>KPI</th><th>Target</th><th>Accomplishment</th><th>Rating %</th><th>Timeline</th><th>Focal</th>
                  {role === "system_admin" && <th>Action</th>}
                </tr>
              </thead>
              <tbody>
                {filteredData.map(d => (
                  <tr key={d.id}>
                    <td>{d.year}</td>
                    <td>{d.operatingUnit}</td>
                    <td>{d.pap}</td>
                    <td>{d.kpi}</td>
                    <td>{d.target}</td>
                    <td>{d.accomplishment}</td>
                   <td
                  style={{
                  fontWeight: "bold",
                 color: getPerformanceColor(
               d.target
        ? Math.min((d.accomplishment / d.target) * 100, 100)
        : 0
                   )
                    }}
                    >
                    {d.target
    ? Math.min((d.accomplishment / d.target) * 100, 100).toFixed(1)
    : 0}%
                    </td>
                    <td>{d.timeline}</td>
                    <td>{d.focalPerson}</td>
                    {(role === "system_admin" || role === "administrator") && (
  <td>
    <button onClick={() => handleEdit(d.id)}>Edit</button>
    <button onClick={() => handleDelete(d.id)}>Delete</button>
  </td>
)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

    
{/* KPI FORM */}
{(role === "system_admin" || role === "administrator") && (
    <div style={box}>
        <h3>{editId ? "Edit KPI" : "Add KPI"}</h3>

        <form onSubmit={handleSubmit} style={form}>
            {Object.keys(formData).map((k) => (
                <div
                    key={k}
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 4,
                        flex: "1 1 220px"
                    }}
                >
                    <label
                        style={{
                            fontSize: 12,
                            fontWeight: 600,
                            color: "#555"
                        }}
                    >
                        {k.toUpperCase()}
                    </label>

                    {k === "kpi" ? (
                        <select
                            name="kpi"
                            ref={kpiInputRef}
                            value={formData.kpi || ""}
                            onChange={handleChange}
                            style={{
                                padding: "8px 10px",
                                borderRadius: 6,
                                border: "1px solid #ccc",
                                fontSize: 14
                            }}
                        >
                            <option value="">Select KPI</option>

                            {kpis
                                .filter(kpi =>
                                    kpi.status === "ACTIVE" &&
                                    formData.pap &&
                                    kpi.papName === formData.pap
                                )
                                .map(kpi => (
                                    <option key={kpi.id} value={kpi.name}>
                                        {kpi.name}
                                    </option>
                                ))}
                        </select>

                    ) : k === "pap" ? (
                        <select
                            name="pap"
                            value={formData.pap || ""}
                            onChange={handleChange}
                            style={{
                                padding: "8px 10px",
                                borderRadius: 6,
                                border: "1px solid #ccc",
                                fontSize: 14
                            }}
                        >
                            <option value="">Select PAP</option>

                            {paps
                                .filter(pap => {
                                    if (pap.status !== "ACTIVE") return false;
                                    if (!formData.focalPerson) return false;

                                    return Array.isArray(pap.focalshipNames) &&
                                        pap.focalshipNames.includes(formData.focalPerson);
                                })
                                .map(pap => (
                                    <option key={pap.id} value={pap.name}>
                                        {pap.name}
                                    </option>
                                ))}
                        </select>

                    ) : k === "focalPerson" ? (
                        <select
                            name="focalPerson"
                            value={formData.focalPerson || ""}
                            onChange={handleChange}
                            style={{
                                padding: "8px 10px",
                                borderRadius: 6,
                                border: "1px solid #ccc",
                                fontSize: 14
                            }}
                        >
                            <option value="">Select Focal Person</option>

                            {focalships
                                .filter(focalship => {
                                    if (focalship.status !== "ACTIVE") return false;

                                    if (!formData.operatingUnit) {
                                        return role === "system_admin";
                                    }

                                    const selectedUnit = operatingUnits.find(
                                        unit => unit.name === formData.operatingUnit
                                    );

                                    if (!selectedUnit) return false;

                                    return Array.isArray(focalship.operatingUnitIds) &&
                                        focalship.operatingUnitIds.some(
                                            id => Number(id) === Number(selectedUnit.id)
                                        );
                                })
                                .map(focalship => (
                                    <option
                                        key={focalship.id}
                                        value={focalship.shortName}
                                    >
                                        {focalship.shortName}
                                    </option>
                                ))}
                        </select>

                    ) : k === "timeline" ? (
                        <select
                            name="timeline"
                            value={formData.timeline || ""}
                            onChange={handleChange}
                            style={{
                                padding: "8px 10px",
                                borderRadius: 6,
                                border: "1px solid #ccc",
                                fontSize: 14
                            }}
                        >
                            <option value="">Select Timeline</option>

                            {timelines
                                .filter(item => item.status === "ACTIVE")
                                .map(item => (
                                    <option key={item.id} value={item.name}>
                                        {item.name}
                                    </option>
                                ))}
                        </select>

                    ) : k === "operatingUnit" ? (
                        role === "administrator" ? (
                            <input
                                name="operatingUnit"
                                value={formData.operatingUnit || operatingUnit}
                                readOnly
                                style={{
                                    padding: "8px 10px",
                                    borderRadius: 6,
                                    border: "1px solid #ccc",
                                    fontSize: 14,
                                    backgroundColor: "#f5f5f5"
                                }}
                            />
                        ) : (
                            <select
                                name="operatingUnit"
                                value={formData.operatingUnit}
                                onChange={handleChange}
                                style={{
                                    padding: "8px 10px",
                                    borderRadius: 6,
                                    border: "1px solid #ccc",
                                    fontSize: 14
                                }}
                            >
                                <option value="">Select Operating Unit</option>

                                {operatingUnits
                                    .filter(unit => unit.status === "ACTIVE")
                                    .map(unit => (
                                        <option key={unit.id} value={unit.name}>
                                            {unit.name}
                                        </option>
                                    ))}
                            </select>
                        )

                    ) : (
                        <input
                            name={k}
                            value={formData[k]}
                            onChange={handleChange}
                            type={
                                ["year", "target", "accomplishment"].includes(k)
                                    ? "number"
                                    : "text"
                            }
                            style={{
                                padding: "8px 10px",
                                borderRadius: 6,
                                border: "1px solid #ccc",
                                fontSize: 14
                            }}
                        />
                    )}
                </div>
            ))}

                <button style={btn}>Save</button>
        </form>
    </div>
)}

      </> 
    )}

{/* USERS */}
{activeTab === "users" &&
 (role === "system_admin" || role === "administrator") && (
        <div style={box}>
          <h3>User Management</h3>
       <form
  onSubmit={async (e) => {
    e.preventDefault();

    try {

      if (editUserIndex !== null) {

        await apiFetch(
  `/api/users/${editUserData.id}`,
  {
    method: "PUT",
    body: JSON.stringify(editUserData)
  }
);

        setEditUserIndex(null);

      } else {

      const userToSave =
  role === "administrator"
    ? {
        ...newUser,
        role: "user"
      }
    : newUser;

await apiFetch("/api/users", {
  method: "POST",
  body: JSON.stringify(userToSave)
});

        setNewUser({
    username: "",
    password: "",
    role:
        role === "system_admin"
            ? "administrator"
            : "user",

    operatingUnit:
        role === "system_admin"
            ? ""
            : operatingUnit,

    focalship: ""
});

      }

      loadUsers();

    } catch (err) {
      console.error(err);
      alert("Database error");
    }
  }}
>
  <input
  placeholder="Username"
  value={editUserIndex !== null ? editUserData.username : newUser.username}
  onChange={e =>
    editUserIndex !== null
      ? setEditUserData({ ...editUserData, username: e.target.value })
      : setNewUser({ ...newUser, username: e.target.value })
  }
/>

<input
  placeholder="Password"
  value={editUserIndex !== null ? editUserData.password : newUser.password}
  onChange={e =>
    editUserIndex !== null
      ? setEditUserData({ ...editUserData, password: e.target.value })
      : setNewUser({ ...newUser, password: e.target.value })
  }
/>

<select
  value={
    editUserIndex !== null
      ? editUserData.role
      : newUser.role
  }
 onChange={e => {

  const selectedRole = e.target.value;

  if (editUserIndex !== null) {

    setEditUserData({
      ...editUserData,
      role: selectedRole,

      operatingUnit:
        selectedRole === "system_admin"
          ? "ALL"
          : editUserData.operatingUnit,

      focalship:
        selectedRole === "system_admin" ||
        selectedRole === "administrator"
          ? "ALL"
          : ""
    });

  } else {

    setNewUser({
      ...newUser,
      role: selectedRole,

      operatingUnit:
        selectedRole === "system_admin"
          ? "ALL"
          : newUser.operatingUnit,

      focalship:
        selectedRole === "system_admin" ||
        selectedRole === "administrator"
          ? "ALL"
          : ""
    });

  }
}}
>

{role === "system_admin" ? (
<>
    <option value="system_admin">System Administrator</option>
    <option value="administrator">Administrator</option>
    <option value="user">User</option>
</>
) : (
<>
    <option value="user">User</option>
</>
)}

</select>

{(
    editUserIndex !== null
        ? editUserData.role
        : newUser.role
) === "system_admin" ? (

    <input
        value="ALL"
        readOnly
        style={{
            background: "#f5f5f5",
            fontWeight: "bold"
        }}
    />

) : role === "system_admin" ? (

    <select
        value={
            editUserIndex !== null
                ? editUserData.operatingUnit
                : newUser.operatingUnit
        }
        onChange={e =>
            editUserIndex !== null
                ? setEditUserData({
                    ...editUserData,
                    operatingUnit: e.target.value
                })
                : setNewUser({
                    ...newUser,
                    operatingUnit: e.target.value
                })
        }
    >

        <option value="">
            Select Operating Unit
        </option>

        {operatingUnits
            .filter(unit => unit.status === "ACTIVE")
            .map(unit => (
                <option
                    key={unit.id}
                    value={unit.name}
                >
                    {unit.name}
                </option>
            ))
        }

    </select>

) : (

    <input
        value={operatingUnit}
        readOnly
    />

)}

{(
  editUserIndex !== null
    ? editUserData.role
    : newUser.role
) === "system_admin" ||
(
  editUserIndex !== null
    ? editUserData.role
    : newUser.role
) === "administrator" ? (

  <input
    value="ALL"
    readOnly
    style={{
      background: "#f5f5f5",
      fontWeight: "bold"
    }}
  />

) : (

  <select
    value={
      editUserIndex !== null
        ? editUserData.focalship
        : newUser.focalship
    }
    onChange={e =>
      editUserIndex !== null
        ? setEditUserData({
            ...editUserData,
            focalship: e.target.value
          })
        : setNewUser({
            ...newUser,
            focalship: e.target.value
          })
    }
  >

    <option value="">
      Select Focalship
    </option>

    {focalships
  .filter(focal => {

    
 const selectedOperatingUnit =
      editUserIndex !== null
        ? editUserData.operatingUnit
        : (
            role === "administrator"
              ? operatingUnit
              : newUser.operatingUnit
          );
    const selectedUnit = operatingUnits.find(
      unit => unit.name === selectedOperatingUnit
    );

    if (!selectedUnit) {
      return false;
    }

    return focal.operatingUnitIds?.includes(
      selectedUnit.id
    );

  })
     .map(focal => (
  <option
    key={focal.id}
    value={focal.shortName}
  >
    {focal.shortName}
  </option>
))
    }

  </select>

)}

<button style={btn}>
  {editUserIndex !== null ? "Update" : "Add"} User
</button>          
          </form>

<hr style={{ margin: "20px 0" }} />

<table className="admin-table">
  
  <thead>
    <tr style={{ background: "#1976d2", color: "white" }}>
      <th>ID</th>
    <th>Username</th>
    <th>Role</th>
    <th>Operating Unit</th>
    <th>Focalship</th>
    <th>Status</th>
    <th>Actions</th>
    </tr>
  </thead>

 <tbody>
  {users.map(user => (
    <tr key={user.id}>
      <td>{user.id}</td>
      <td>{user.username}</td>
      <td>{user.role}</td>
      <td>{user.operatingUnit}</td>
      <td>{user.focalship}</td>
      <td>{user.status}</td>

      <td>
        <button
           style={buttonStyles.edit}
          onClick={() => {
            setEditUserIndex(user.id);
            setEditUserData(user);
          }}
        >
          Edit
        </button>

       {user.role !== "system_admin" && (

  <button
       style={
        user.status === "ACTIVE"
            ? buttonStyles.deactivate
            : buttonStyles.activate
    }
    onClick={async () => {
      const action =
  user.status === "ACTIVE"
    ? "deactivate"
    : "activate";

if (!window.confirm(`Are you sure you want to ${action} this user?`)) {
  return;
}

     await apiFetch(`/api/users/${user.id}/status`, {
    method: "PUT"
});

      loadUsers();
    }}
  >
    {user.status === "ACTIVE"
        ? "Deactivate"
        : "Activate"}
  </button>

)}

      </td>
    </tr>
  ))}
</tbody>

</table>

        </div>
      )}

      {/* ===================== OPERATING UNITS ===================== */}

{activeTab === "operatingUnits" && role === "system_admin" && (

<div style={box}>

    <div
        style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 15
        }}
    >
        <div>
            <h2 style={{ margin: 0 }}>
                Operating Unit Management
            </h2>

            <p
                style={{
                    marginTop: 5,
                    color: "#666"
                }}
            >
                Manage all TESDA Operating Units here.
            </p>
        </div>

        <button
            style={btn}
            onClick={() => {
                setEditOperatingUnit(null);

                setOperatingUnitForm({
                    code: "",
                    name: "",
                    status: "ACTIVE"
                });
            }}
        >
            + Add Operating Unit
        </button>

    </div>

{/* ===========================
    ADD / EDIT OPERATING UNIT
=========================== */}

<div
  style={{
    background: "#f8f9fa",
    border: "1px solid #ddd",
    borderRadius: 8,
    padding: 15,
    marginBottom: 20
  }}
>

  <h3 style={{ marginTop: 0 }}>
    {editOperatingUnit ? "Edit Operating Unit" : "Add Operating Unit"}
  </h3>

  <div
    style={{
      display: "grid",
      gridTemplateColumns: "1fr 2fr 1fr",
      gap: 15
    }}
  >

    {/* CODE */}

    <div>
      <label>Code</label>

      <input
        type="text"
        value={operatingUnitForm.code}
        onChange={(e) =>
          setOperatingUnitForm(prev => ({
            ...prev,
            code: e.target.value
          }))
        }
        style={input}
      />
    </div>

    {/* NAME */}

    <div>
      <label>Operating Unit</label>

      <input
        type="text"
        value={operatingUnitForm.name}
        onChange={(e) =>
          setOperatingUnitForm(prev => ({
            ...prev,
            name: e.target.value
          }))
        }
        style={input}
      />
    </div>

    {/* STATUS */}

    <div>
      <label>Status</label>

      <select
        value={operatingUnitForm.status}
        onChange={(e) =>
          setOperatingUnitForm(prev => ({
            ...prev,
            status: e.target.value
          }))
        }
        style={input}
      >
        <option value="ACTIVE">ACTIVE</option>
        <option value="INACTIVE">INACTIVE</option>
      </select>
    </div>

  </div>

  <div
    style={{
      marginTop: 20,
      display: "flex",
      gap: 10
    }}
  >

   <button
    style={buttonStyles.save}
    onClick={saveOperatingUnit}
>
    {editOperatingUnit === null
        ? "Save Operating Unit"
        : "Save Changes"}
</button>

    {editOperatingUnit !== null && (
    <button
        style={buttonStyles.cancel}
        onClick={cancelOperatingUnit}
    >
        Cancel
    </button>
)}

  </div>

</div>

    <table
        style={{
            width: "100%",
            borderCollapse: "collapse",
            marginTop: 20
        }}
    >

       <thead>
    <tr
        style={{
            background: "#1976d2",
            color: "white"
        }}
    >
        <th style={{ textAlign: "left", padding: "10px" }}>ID</th>
        <th style={{ textAlign: "left", padding: "10px" }}>Code</th>
        <th style={{ textAlign: "left", padding: "10px" }}>Operating Unit</th>
        <th style={{ textAlign: "left", padding: "10px" }}>Status</th>
        <th style={{ textAlign: "left", padding: "10px" }}>Actions</th>
    </tr>
</thead>

        <tbody>
    {operatingUnits.map(unit => (
        <tr key={unit.id}>
            <td style={{ padding: "10px" }}>{unit.id}</td>
            <td style={{ padding: "10px" }}>{unit.code}</td>
            <td style={{ padding: "10px" }}>{unit.name}</td>
            <td style={{ padding: "10px" }}>{unit.status}</td>
          <td style={{ padding: "10px" }}>

  <div
    style={{
      display: "flex",
      gap: "8px",
      alignItems: "center"
    }}
  >
    <button
      style={buttonStyles.edit}
      onClick={() => {
        setEditOperatingUnit(unit.id);

        setOperatingUnitForm({
          code: unit.code,
          name: unit.name,
          status: unit.status
        });
      }}
    >
      Edit
    </button>

    <button
      style={
        unit.status === "ACTIVE"
          ? buttonStyles.deactivate
          : buttonStyles.activate
      }
      onClick={() => toggleOperatingUnitStatus(unit)}
    >
      {unit.status === "ACTIVE"
        ? "Deactivate"
        : "Activate"}
    </button>

  </div>

</td>
        </tr>
    ))}
</tbody>

    </table>

</div>

)}

{activeTab === "masterData" && role === "system_admin" && (

    <MasterData />

)}

{activeTab === "focalships" && role === "system_admin" && (

<div style={box}>

    <div
        style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 15
        }}
    >

        <div>

            <h2 style={{ margin: 0 }}>
                Focalship Management
            </h2>

            <p
                style={{
                    marginTop: 5,
                    color: "#666"
                }}
            >
                Manage TESDA Focalships here.
            </p>

        </div>

        <button
            style={btn}
        >
            + Add Focalship
        </button>

    </div>

</div>

)}

 {/* ===================== FOOTER ===================== */}
<footer
  style={{
    marginTop: 40,
    background: "#0038A8",
    color: "#fff",
    borderTop: "4px solid #E30613",
    borderRadius: "10px 10px 0 0",
    padding: "15px 20px 10px"
  }}
>
  {/* Top Section */}
  <div
    style={{
      display: "flex",
      justifyContent: "space-between",
      alignItems: "flex-start",
      flexWrap: "wrap",
      gap: 20
    }}
  >
    {/* Left */}
    <div
      style={{
        flex: 1,
        minWidth: "250px",
        textAlign: "left"
      }}
    >
      <div
        style={{
          fontSize: 15,
          fontWeight: "bold",
          marginBottom: 4
        }}
      >
        TESDA Bukidnon Provincial Office
      </div>

      <div style={{ fontSize: 12 }}>
        Office Performance Commitment and Review (OPCR)
      </div>

      <div
        style={{
          fontSize: 11,
          opacity: 0.9
        }}
      >
        Executive Monitoring Dashboard
      </div>
    </div>

    {/* Right */}
    <div
      style={{
        flex: 1,
        minWidth: "220px",
        textAlign: "right"
      }}
    >
      <div
        style={{
          fontSize: 11,
          opacity: 0.9
        }}
      >
        Program and Developed by
      </div>

      <div
        style={{
          fontSize: 15,
          fontWeight: "bold",
          color: "#FFD54F",
          margin: "3px 0"
        }}
      >
        Mat Perater Macote
      </div>

      <div
        style={{
          fontSize: 11
        }}
      >
        Technical Support Staff
      </div>
    </div>
  </div>

  {/* Divider */}
  <hr
    style={{
      border: "none",
      borderTop: "1px solid rgba(255,255,255,.25)",
      margin: "12px 0 8px"
    }}
  />

  {/* Bottom */}
  <div
    style={{
      textAlign: "center",
      fontSize: 11,
      lineHeight: 1.6,
      opacity: 0.95
    }}
  >
    Version 1.0.0
    <br />
    © {new Date().getFullYear()} TESDA Bukidnon Provincial Office
    <br />
    All Rights Reserved
  </div>
</footer>
      
    </div>
  );
}

/* ===================== HELPERS ===================== */
const ChartBox = ({ title, annotation, children }) => (
  <div style={{ background: "#fff", padding: 20, marginBottom: 30, borderRadius: 10 }}>
    <h3 style={{ marginBottom: 4 }}>{title}</h3>

    {annotation && (
      <div style={{ fontSize: 12, color: "#666", marginBottom: 12 }}>
        {annotation}
      </div>
    )}

    <ResponsiveContainer width="100%" height={280}>
      {children}
    </ResponsiveContainer>
  </div>
);

const LegendItem = ({ color, label }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
    <span
      style={{
        width: 12,
        height: 12,
        backgroundColor: color,
        display: "inline-block",
        borderRadius: 2
      }}
    />
    <span>{label}</span>
  </div>
);


/*------SUMMARY CARD--------*/
const SummaryCard = ({ title, value, color }) => {

  const getIcon = () => {

    if (title.includes("Total"))
      return "📊";

    if (title.includes("Completed"))
      return "✅";

    if (title.includes("Ongoing"))
      return "🟡";

    if (title.includes("Delayed"))
      return "🔴";

    if (title.includes("Rating"))
      return "⭐";

    if (title.includes("PAP"))
      return "📁";

    return "📌";
  };

  return (

    <div
      style={{
        background: "#ffffff",
        borderRadius: 14,
        padding: 20,
        borderLeft: `7px solid ${color}`,
        boxShadow: "0 8px 18px rgba(0,0,0,0.08)",
        transition: "all .25s ease",
        cursor: "pointer"
      }}

      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-6px)";
        e.currentTarget.style.boxShadow =
          "0 12px 24px rgba(0,0,0,.18)";
      }}

      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0px)";
        e.currentTarget.style.boxShadow =
          "0 8px 18px rgba(0,0,0,.08)";
      }}

    >

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center"
        }}
      >

        <div>

          <div
            style={{
              fontSize: 13,
              color: "#666",
              fontWeight: 600,
              marginBottom: 8
            }}
          >
            {title}
          </div>

          <div
            style={{
              fontSize: 34,
              fontWeight: "bold",
              color
            }}
          >
            {value}
          </div>

        </div>

        <div
          style={{
            fontSize: 42
          }}
        >
          {getIcon()}
        </div>

      </div>

    </div>

  );

};

/* ===================== STYLES ===================== */
const container = {
  padding: 15,
  background: "#f4f6f8",
  minHeight: "100vh",
  maxWidth: "1600px",
  margin: "0 auto"
};
const box = { background: "#fff", padding: 20, marginTop: 20, borderRadius: 10 };
const form = { display: "flex", gap: 10, flexWrap: "wrap" };
const btn = { padding: "8px 16px", background: "#1976d2", color: "#fff", border: "none", borderRadius: 5 };

const filterRow = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
  gap: 12,
  alignItems: "center"
};
const filterStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "10px",
  borderRadius: 6,
  border: "1px solid #ccc",
  fontSize: 14
};
const input = {
  width: "100%",
  padding: "10px",
  border: "1px solid #ccc",
  borderRadius: "6px",
  fontSize: "14px",
  boxSizing: "border-box"
};
export default OPCRDashboard;

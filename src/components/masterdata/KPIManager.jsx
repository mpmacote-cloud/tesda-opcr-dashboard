import React, { useEffect, useState } from "react";
import { apiFetch } from "../../api";
import { buttonStyles } from "../../styles/buttonStyles";

function KPIManager() {

    const [kpis, setKpis] = useState([]);
    const [paps, setPaps] = useState([]);
    const [focalships, setFocalships] = useState([]);

    const [kpiForm, setKpiForm] = useState({
        name: "",
        papId: "",
        focalshipId: "",
        status: "ACTIVE"
    });

    const [editKPI, setEditKPI] = useState(null);

    // =========================================
// FILTER FOCALSHIPS BASED ON SELECTED PAP
// =========================================

const selectedPAP = paps.find(
    (pap) => Number(pap.id) === Number(kpiForm.papId)
);

const availableFocalships = selectedPAP
    ? focalships.filter((focalship) =>
        selectedPAP.focalshipIds?.includes(
            Number(focalship.id)
        )
    )
    : [];

    // =========================================
    // LOAD FOCALSHIPS
    // =========================================

    const loadFocalships = async () => {

        try {

            const res = await apiFetch(
                "/api/master/focalships"
            );

            const data = await res.json();

            if (Array.isArray(data)) {
                setFocalships(data);
            }

        } catch (err) {

            console.error(
                "Unable to load Focalships:",
                err
            );

        }

    };

    // =========================================
    // LOAD PAPs
    // =========================================

    const loadPAPs = async () => {

        try {

            const res = await apiFetch(
                "/api/master/paps"
            );

            const data = await res.json();

            if (Array.isArray(data)) {
                setPaps(data);
            }

        } catch (err) {

            console.error(
                "Unable to load PAPs:",
                err
            );

        }

    };

    // =========================================
    // LOAD KPIs
    // =========================================

    const loadKPIs = async () => {

        try {

            const res = await apiFetch(
                "/api/master/kpis"
            );

            const data = await res.json();

            if (Array.isArray(data)) {
                setKpis(data);
            }

        } catch (err) {

            console.error(
                "Unable to load KPIs:",
                err
            );

        }

    };

    // =========================================
    // INITIAL LOAD
    // =========================================

    useEffect(() => {

        loadFocalships();
        loadPAPs();
        loadKPIs();

    }, []);

    // =========================================
// LOAD KPI INTO FORM FOR EDITING
// =========================================

useEffect(() => {

    if (editKPI) {

        setKpiForm({
            name: editKPI.name || "",
            papId: editKPI.papId || "",
            focalshipId: editKPI.focalshipId || "",
            status: editKPI.status || "ACTIVE"
        });

    }

}, [editKPI]);

    // =========================================
// HANDLE PAP CHANGE
// =========================================

const handlePAPChange = (e) => {

    const papId = e.target.value;

    setKpiForm((prev) => ({
        ...prev,
        papId,
        focalshipId: ""
    }));

};

// =========================================
// SAVE KPI
// =========================================

const saveKPI = async () => {

    try {

        // =========================================
        // VALIDATION
        // =========================================

        if (!kpiForm.name.trim()) {

            alert("Please enter KPI name.");
            return;

        }

        if (!kpiForm.papId) {

            alert("Please select a PAP.");
            return;

        }

        if (!kpiForm.focalshipId) {

            alert("Please select a Focalship.");
            return;

        }

        // =========================================
        // SAVE KPI
        // =========================================

        const url = editKPI
    ? `/api/master/kpis/${editKPI.id}`
    : "/api/master/kpis";

const method = editKPI ? "PUT" : "POST";

const res = await apiFetch(
    url,
    {
        method,
        body: JSON.stringify({
            name: kpiForm.name.trim(),
            papId: Number(kpiForm.papId),
            focalshipId: Number(kpiForm.focalshipId),
            status: kpiForm.status
        })
    }
);

        const data = await res.json();

        // =========================================
        // HANDLE RESPONSE
        // =========================================

        if (!data.success) {

            alert(
                data.message ||
                "Unable to save KPI."
            );

            return;

        }

        alert(
    editKPI
        ? "KPI updated successfully."
        : "KPI added successfully."
);

        // =========================================
        // RELOAD KPI LIST
        // =========================================

        await loadKPIs();

        // =========================================
        // RESET FORM
        // =========================================

        setKpiForm({
            name: "",
            papId: "",
            focalshipId: "",
            status: "ACTIVE"
        });

        setEditKPI(null);

    } catch (err) {

        console.error(err);

        alert("Unable to save KPI.");

    }

};


  return (
    <div>

        <h2>KPI Management</h2>

        <div
            style={{
                background: "#f7f7f7",
                padding: 20,
                borderRadius: 8,
                marginTop: 20
            }}
        >

            <h3>Add KPI</h3>

            {/* =========================================
                KPI NAME
            ========================================= */}

            <div style={{ marginBottom: 15 }}>

                <label>KPI Name</label>

                <input
                    type="text"
                    value={kpiForm.name}
                    onChange={(e) =>
                        setKpiForm((prev) => ({
                            ...prev,
                            name: e.target.value
                        }))
                    }
                    style={{
                        width: "100%",
                        padding: 8,
                        marginTop: 5,
                        boxSizing: "border-box"
                    }}
                />

            </div>


            {/* =========================================
                PAP
            ========================================= */}

            <div style={{ marginBottom: 15 }}>

                <label>PAP</label>

                <select
                    value={kpiForm.papId}
                    onChange={handlePAPChange}
                    style={{
                        width: "100%",
                        padding: 8,
                        marginTop: 5
                    }}
                >

                    <option value="">
                        Select PAP
                    </option>

                    {paps
                        .filter(
                            (pap) =>
                                pap.status === "ACTIVE"
                        )
                        .map((pap) => (

                            <option
                                key={pap.id}
                                value={pap.id}
                            >
                                {pap.name}
                            </option>

                        ))}

                </select>

            </div>


            {/* =========================================
                FOCALSHIP
            ========================================= */}

            <div style={{ marginBottom: 15 }}>

                <label>Focalship</label>

                <select
                    value={kpiForm.focalshipId}
                    onChange={(e) =>
                        setKpiForm((prev) => ({
                            ...prev,
                            focalshipId:
                                e.target.value
                        }))
                    }
                    disabled={!kpiForm.papId}
                    style={{
                        width: "100%",
                        padding: 8,
                        marginTop: 5
                    }}
                >

                    <option value="">
                        {!kpiForm.papId
                            ? "Select PAP first"
                            : "Select Focalship"}
                    </option>

                    {availableFocalships
                        .filter(
                            (focalship) =>
                                focalship.status ===
                                "ACTIVE"
                        )
                        .map((focalship) => (

                            <option
                                key={focalship.id}
                                value={focalship.id}
                            >
                                {focalship.shortName}
                            </option>

                        ))}

                </select>

            </div>


            {/* =========================================
                STATUS
            ========================================= */}

                     <div style={{ marginBottom: 15 }}>

                <label>Status</label>

                <select
                    value={kpiForm.status}
                    onChange={(e) =>
                        setKpiForm((prev) => ({
                            ...prev,
                            status: e.target.value
                        }))
                    }
                    style={{
                        width: "100%",
                        padding: 8,
                        marginTop: 5
                    }}
                >

                    <option value="ACTIVE">
                        ACTIVE
                    </option>

                    <option value="INACTIVE">
                        INACTIVE
                    </option>

                </select>

            </div>

            {/* =========================================
                SAVE KPI
            ========================================= */}

            <div style={{ marginTop: 20 }}>

                <button
                    style={buttonStyles.save}
                    onClick={saveKPI}
                >
                    {editKPI ? "Update KPI" : "Save KPI"}
                </button>
               {editKPI && (
    <button
        type="button"
        onClick={() => {
            setEditKPI(null);

            setKpiForm({
                name: "",
                papId: "",
                focalshipId: "",
                status: "ACTIVE"
            });
        }}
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

                 {/* =========================================
                KPI TABLE
            ========================================= */}

            <hr style={{ margin: "30px 0" }} />

            <h3>KPI List</h3>

            <table
                style={{
                    width: "100%",
                    borderCollapse: "collapse"
                }}
            >
                <thead>
                    <tr
                        style={{
                            background: "#1976d2",
                            color: "#fff"
                        }}
                    >
                        <th style={{ padding: 10, textAlign: "left" }}>
                            ID
                        </th>

                        <th style={{ padding: 10, textAlign: "left" }}>
                            KPI
                        </th>

                        <th style={{ padding: 10, textAlign: "left" }}>
                            PAP
                        </th>

                        <th style={{ padding: 10, textAlign: "left" }}>
                            Focalship
                        </th>

                        <th style={{ padding: 10, textAlign: "left" }}>
                            Status
                        </th>

                        <th style={{ padding: 10, textAlign: "left" }}>
                            Actions
                        </th>
                    </tr>
                </thead>

                <tbody>
                    {kpis.map((kpi) => (
                        <tr
                            key={kpi.id}
                            style={{
                                borderBottom: "1px solid #ddd"
                            }}
                        >
                            <td style={{ padding: 10 }}>
                                {kpi.id}
                            </td>

                            <td style={{ padding: 10 }}>
                                {kpi.name}
                            </td>

                            <td style={{ padding: 10 }}>
                                {kpi.papName}
                            </td>

                            <td style={{ padding: 10 }}>
                                {kpi.focalshipShortName}
                            </td>

                            <td style={{ padding: 10 }}>
                                {kpi.status}
                            </td>

                            <td style={{ padding: 10 }}>

    <button
        style={buttonStyles.edit}
        onClick={() => setEditKPI(kpi)}
    >
        Edit
    </button>

</td>
                        </tr>
                    ))}
                </tbody>
            </table>

        </div>

    </div>
);
}

export default KPIManager;
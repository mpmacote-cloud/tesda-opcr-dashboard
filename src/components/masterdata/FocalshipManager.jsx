import React, { useEffect, useState } from "react";
import { apiFetch } from "../../api";
import { buttonStyles } from "../../styles/buttonStyles";

function FocalshipManager() {
  const [focalships, setFocalships] = useState([]);
  const [operatingUnits, setOperatingUnits] = useState([]);

  const [focalshipForm, setFocalshipForm] = useState({
    shortName: "",
    fullName: "",
    operatingUnitIds: [],
    status: "ACTIVE"
  });
const [editFocalship, setEditFocalship] = useState(null);
  // ==========================
  // LOAD OPERATING UNITS
  // ==========================

  const loadOperatingUnits = async () => {
    try {
      const res = await apiFetch("/api/master/operating-units");
      const data = await res.json();

      if (Array.isArray(data)) {
        setOperatingUnits(data);
      }

    } catch (err) {
      console.error("Unable to load Operating Units:", err);
    }
  };

  // ==========================
  // LOAD FOCALSHIPS
  // ==========================

  const loadFocalships = async () => {
    try {
      const res = await apiFetch("/api/master/focalships");
      const data = await res.json();

      if (Array.isArray(data)) {
        setFocalships(data);
      }

    } catch (err) {
      console.error("Unable to load Focalships:", err);
    }
  };

  // ==========================
  // INITIAL LOAD
  // ==========================

  useEffect(() => {
    loadOperatingUnits();
    loadFocalships();
  }, []);

  useEffect(() => {
  if (editFocalship) {
    setFocalshipForm({
      shortName: editFocalship.shortName || "",
      fullName: editFocalship.fullName || "",
      operatingUnitIds: editFocalship.operatingUnitIds || [],
      status: editFocalship.status || "ACTIVE"
    });
  }
}, [editFocalship]);
  // ==========================
  // TOGGLE OPERATING UNIT
  // ==========================

  const toggleOperatingUnit = (unitId) => {
    setFocalshipForm((prev) => {
      const exists = prev.operatingUnitIds.includes(unitId);

      return {
        ...prev,
        operatingUnitIds: exists
          ? prev.operatingUnitIds.filter((id) => id !== unitId)
          : [...prev.operatingUnitIds, unitId]
      };
    });
  };

  // ==========================
  // SAVE FOCALSHIP
  // ==========================

 const saveFocalship = async () => {
  try {
    if (
      !focalshipForm.shortName.trim() ||
      !focalshipForm.fullName.trim() ||
      focalshipForm.operatingUnitIds.length === 0
    ) {
      alert(
        "Please enter Short Name, Full Name, and select at least one Operating Unit."
      );

      return;
    }

    const isEditing = !!editFocalship;

    const url = isEditing
      ? `/api/master/focalships/${editFocalship.id}`
      : "/api/master/focalships";

    const method = isEditing ? "PUT" : "POST";

    const res = await apiFetch(url, {
      method,
      body: JSON.stringify(focalshipForm)
    });

    const data = await res.json();

    if (!data.success) {
      alert(data.message);
      return;
    }

    alert(
      isEditing
        ? "Focalship updated successfully."
        : "Focalship added successfully."
    );

    await loadFocalships();

    setEditFocalship(null);

    setFocalshipForm({
      shortName: "",
      fullName: "",
      operatingUnitIds: [],
      status: "ACTIVE"
    });

  } catch (err) {
    console.error(err);

    alert(
      editFocalship
        ? "Unable to update Focalship."
        : "Unable to save Focalship."
    );
  }
};

// ==========================
// TOGGLE FOCALSHIP STATUS
// ==========================

const toggleFocalshipStatus = async (focalship) => {
  try {
    const newStatus =
      focalship.status === "ACTIVE"
        ? "INACTIVE"
        : "ACTIVE";

    const action =
      newStatus === "ACTIVE"
        ? "activate"
        : "deactivate";

    if (
      !window.confirm(
        `Are you sure you want to ${action} this Focalship?`
      )
    ) {
      return;
    }

    const res = await apiFetch(
      `/api/master/focalships/${focalship.id}/status`,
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

    if (!data.success) {
      alert(
        data.message ||
        "Unable to update Focalship status."
      );

      return;
    }

    await loadFocalships();

  } catch (err) {
    console.error(err);

    alert(
      "Unable to update Focalship status."
    );
  }
};

  return (
    <div
      style={{
        background: "#fff",
        padding: 20,
        borderRadius: 10,
        boxShadow: "0 2px 6px rgba(0,0,0,.15)"
      }}
    >
      {/* ================= HEADER ================= */}

      <div
        style={{
          marginBottom: 20
        }}
      >
        <h2 style={{ margin: 0 }}>
          Focalship Management
        </h2>

        <p
          style={{
            marginTop: 5,
            color: "#666"
          }}
        >
          Manage TESDA focalships and assign them to Operating Units.
        </p>
      </div>

      {/* ================= SUMMARY ================= */}

      <div
        style={{
          background: "#f7f7f7",
          padding: 15,
          borderRadius: 8,
          marginBottom: 25
        }}
      >
        <strong>Total Focalships:</strong>{" "}
        {focalships.length}
      </div>

      {/* ================= FORM ================= */}

      <div
        style={{
          background: "#f7f7f7",
          padding: 20,
          borderRadius: 8
        }}
      >
       <h3 style={{ marginTop: 0 }}>
  {editFocalship ? "Edit Focalship" : "Add Focalship"}
</h3>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 2fr",
            gap: 15
          }}
        >
          {/* SHORT NAME */}

          <div>
            <label>Short Name</label>

            <input
              type="text"
              value={focalshipForm.shortName}
              onChange={(e) =>
                setFocalshipForm((prev) => ({
                  ...prev,
                  shortName: e.target.value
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

          {/* FULL NAME */}

          <div>
            <label>Full Name</label>

            <input
              type="text"
              value={focalshipForm.fullName}
              onChange={(e) =>
                setFocalshipForm((prev) => ({
                  ...prev,
                  fullName: e.target.value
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
        </div>

        {/* ================= OPERATING UNITS ================= */}

        <div
          style={{
            marginTop: 20
          }}
        >
          <label
            style={{
              fontWeight: "bold"
            }}
          >
            Assign Operating Units
          </label>

          <div
            style={{
              marginTop: 10,
              display: "flex",
              flexWrap: "wrap",
              gap: 15
            }}
          >
            {operatingUnits
              .filter((unit) => unit.status === "ACTIVE")
              .map((unit) => (
                <label
                  key={unit.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 5
                  }}
                >
                  <input
                    type="checkbox"
                    checked={focalshipForm.operatingUnitIds.includes(
                      unit.id
                    )}
                    onChange={() =>
                      toggleOperatingUnit(unit.id)
                    }
                  />

                  {unit.name}
                </label>
              ))}
          </div>
        </div>

        {/* ================= STATUS ================= */}

        <div
          style={{
            marginTop: 20,
            maxWidth: 250
          }}
        >
          <label>Status</label>

          <select
            value={focalshipForm.status}
            onChange={(e) =>
              setFocalshipForm((prev) => ({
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

        {/* ================= SAVE ================= */}

        <div
          style={{
            marginTop: 20
          }}
        >
          <button
  style={buttonStyles.save}
  onClick={saveFocalship}
>
  {editFocalship ? "Update Focalship" : "Save Focalship"}
</button>
{editFocalship && (
  <button
    type="button"
    onClick={() => {
      setEditFocalship(null);

      setFocalshipForm({
        shortName: "",
        fullName: "",
        operatingUnitIds: [],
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
      </div>

      {/* ================= TABLE ================= */}

      <hr style={{ margin: "30px 0" }} />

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
              Short Name
            </th>

            <th style={{ padding: 10, textAlign: "left" }}>
              Full Name
            </th>

            <th style={{ padding: 10, textAlign: "left" }}>
              Operating Units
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
          {focalships.map((focalship) => (
            <tr
              key={focalship.id}
              style={{
                borderBottom: "1px solid #ddd"
              }}
            >
              <td style={{ padding: 10 }}>
                {focalship.id}
              </td>

              <td style={{ padding: 10 }}>
                {focalship.shortName}
              </td>

              <td style={{ padding: 10 }}>
                {focalship.fullName}
              </td>

              <td style={{ padding: 10 }}>
                {focalship.operatingUnitNames &&
                  focalship.operatingUnitNames.join(", ")}
              </td>

              <td style={{ padding: 10 }}>
                {focalship.status}
              </td>
              <td style={{ padding: 10 }}>
  <div
    style={{
      display: "flex",
      gap: 8,
      alignItems: "center"
    }}
  >
    <button
      style={buttonStyles.edit}
      onClick={() => setEditFocalship(focalship)}
    >
      Edit
    </button>

    <button
      style={
        focalship.status === "ACTIVE"
          ? buttonStyles.deactivate
          : buttonStyles.activate
      }
      onClick={() =>
        toggleFocalshipStatus(focalship)
      }
    >
      {focalship.status === "ACTIVE"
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
  );
}

export default FocalshipManager;
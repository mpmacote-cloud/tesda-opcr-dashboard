import React, { useEffect, useState } from "react";
import { apiFetch } from "../../api";
import { buttonStyles } from "../../styles/buttonStyles";

function PAPManager() {
  const [paps, setPaps] = useState([]);
  const [focalships, setFocalships] = useState([]);

  const [papForm, setPapForm] = useState({
    name: "",
    focalshipIds: [],
    status: "ACTIVE"
  });

  const [editPAP, setEditPAP] = useState(null);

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
  // LOAD PAPS
  // ==========================

  const loadPAPs = async () => {
    try {
      const res = await apiFetch("/api/master/paps");
      const data = await res.json();

      if (Array.isArray(data)) {
        setPaps(data);
      }
    } catch (err) {
      console.error("Unable to load PAPs:", err);
    }
  };

  // ==========================
  // INITIAL LOAD
  // ==========================

  useEffect(() => {
    loadFocalships();
    loadPAPs();
  }, []);

  // ==========================
  // LOAD EDIT DATA
  // ==========================

  useEffect(() => {
    if (editPAP) {
      setPapForm({
        name: editPAP.name || "",
        focalshipIds: editPAP.focalshipIds || [],
        status: editPAP.status || "ACTIVE"
      });
    }
  }, [editPAP]);

  // ==========================
  // TOGGLE FOCALSHIP
  // ==========================

  const toggleFocalship = (focalshipId) => {
    setPapForm((prev) => {
      const exists = prev.focalshipIds.includes(focalshipId);

      return {
        ...prev,
        focalshipIds: exists
          ? prev.focalshipIds.filter(
              (id) => id !== focalshipId
            )
          : [...prev.focalshipIds, focalshipId]
      };
    });
  };

  // ==========================
  // SAVE PAP
  // ==========================

  const savePAP = async () => {
    try {
      if (
        !papForm.name.trim() ||
        papForm.focalshipIds.length === 0
      ) {
        alert(
          "Please enter PAP name and select at least one Focalship."
        );

        return;
      }

      const isEditing = !!editPAP;

      const url = isEditing
        ? `/api/master/paps/${editPAP.id}`
        : "/api/master/paps";

      const method = isEditing ? "PUT" : "POST";

      const res = await apiFetch(url, {
        method,
        body: JSON.stringify(papForm)
      });

      const data = await res.json();

      if (!data.success) {
        alert(
          data.message ||
          "Unable to save PAP."
        );

        return;
      }

      alert(
        isEditing
          ? "PAP updated successfully."
          : "PAP added successfully."
      );

      await loadPAPs();

      setEditPAP(null);

      setPapForm({
        name: "",
        focalshipIds: [],
        status: "ACTIVE"
      });

    } catch (err) {
      console.error(err);

      alert(
        editPAP
          ? "Unable to update PAP."
          : "Unable to save PAP."
      );
    }
  };

  // ==========================
  // TOGGLE PAP STATUS
  // ==========================

  const togglePAPStatus = async (pap) => {
    try {
      const newStatus =
        pap.status === "ACTIVE"
          ? "INACTIVE"
          : "ACTIVE";

      const action =
        newStatus === "ACTIVE"
          ? "activate"
          : "deactivate";

      if (
        !window.confirm(
          `Are you sure you want to ${action} this PAP?`
        )
      ) {
        return;
      }

      const res = await apiFetch(
        `/api/master/paps/${pap.id}/status`,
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
          "Unable to update PAP status."
        );

        return;
      }

      await loadPAPs();

    } catch (err) {
      console.error(err);

      alert(
        "Unable to update PAP status."
      );
    }
  };

  // ==========================
  // CANCEL EDIT
  // ==========================

  const cancelEdit = () => {
    setEditPAP(null);

    setPapForm({
      name: "",
      focalshipIds: [],
      status: "ACTIVE"
    });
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
          PAP Management
        </h2>

        <p
          style={{
            marginTop: 5,
            color: "#666"
          }}
        >
          Manage Programs, Activities and Projects
          and assign them to Focalships.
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
        <strong>Total PAPs:</strong>{" "}
        {paps.length}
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
          {editPAP
            ? "Edit PAP"
            : "Add PAP"}
        </h3>

        {/* ================= PAP NAME ================= */}

        <div>
          <label>
            PAP Name
          </label>

          <input
            type="text"
            value={papForm.name}
            onChange={(e) =>
              setPapForm((prev) => ({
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

        {/* ================= FOCALSHIPS ================= */}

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
            Assign Focalships
          </label>

          <div
            style={{
              marginTop: 10,
              display: "flex",
              flexWrap: "wrap",
              gap: 15
            }}
          >

            {focalships
              .filter(
                (focalship) =>
                  focalship.status === "ACTIVE"
              )
              .map((focalship) => (

                <label
                  key={focalship.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 5
                  }}
                >

                  <input
                    type="checkbox"
                    checked={papForm.focalshipIds.includes(
                      focalship.id
                    )}
                    onChange={() =>
                      toggleFocalship(
                        focalship.id
                      )
                    }
                  />

                  {focalship.shortName}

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

          <label>
            Status
          </label>

          <select
            value={papForm.status}
            onChange={(e) =>
              setPapForm((prev) => ({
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
            onClick={savePAP}
          >
            {editPAP
              ? "Update PAP"
              : "Save PAP"}
          </button>

          {editPAP && (
            <button
              type="button"
              onClick={cancelEdit}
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

      <hr
        style={{
          margin: "30px 0"
        }}
      />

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

            <th
              style={{
                padding: 10,
                textAlign: "left"
              }}
            >
              ID
            </th>

            <th
              style={{
                padding: 10,
                textAlign: "left"
              }}
            >
              PAP
            </th>

            <th
              style={{
                padding: 10,
                textAlign: "left"
              }}
            >
              Focalships
            </th>

            <th
              style={{
                padding: 10,
                textAlign: "left"
              }}
            >
              Status
            </th>

            <th
              style={{
                padding: 10,
                textAlign: "left"
              }}
            >
              Actions
            </th>

          </tr>

        </thead>

        <tbody>

          {paps.map((pap) => (

            <tr
              key={pap.id}
              style={{
                borderBottom:
                  "1px solid #ddd"
              }}
            >

              <td
                style={{
                  padding: 10
                }}
              >
                {pap.id}
              </td>

              <td
                style={{
                  padding: 10
                }}
              >
                {pap.name}
              </td>

              <td
                style={{
                  padding: 10
                }}
              >
                {pap.focalshipNames &&
                  pap.focalshipNames.join(", ")}
              </td>

              <td
                style={{
                  padding: 10
                }}
              >
                {pap.status}
              </td>

              <td
                style={{
                  padding: 10
                }}
              >

                <div
                  style={{
                    display: "flex",
                    gap: 8,
                    alignItems: "center"
                  }}
                >

                  <button
                    style={buttonStyles.edit}
                    onClick={() =>
                      setEditPAP(pap)
                    }
                  >
                    Edit
                  </button>

                  <button
                    style={
                      pap.status === "ACTIVE"
                        ? buttonStyles.deactivate
                        : buttonStyles.activate
                    }
                    onClick={() =>
                      togglePAPStatus(pap)
                    }
                  >
                    {pap.status === "ACTIVE"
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

export default PAPManager;
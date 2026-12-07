const express = require("express");
const router = express.Router();
const db = require("../db");

// ==========================
// GET ALL OPERATING UNITS
// ==========================
router.get("/operating-units", async (req, res) => {
    try {

       const [rows] = await db.query(`
    SELECT
        id,
        code,
        name,
        status
    FROM operating_units
    ORDER BY name
`);

        res.json(rows);

    } catch (err) {

        console.error(err);

        res.status(500).json({
            success: false,
            message: "Unable to load operating units."
        });

    }
});

router.get("/focalships", async (req, res) => {
    try {

        const [rows] = await db.query(`
            SELECT

                f.id,
                f.shortName,
                f.fullName,
                f.status,

                GROUP_CONCAT(
                    ou.id
                    ORDER BY ou.name
                ) AS operatingUnitIds,

                GROUP_CONCAT(
                    ou.name
                    ORDER BY ou.name
                ) AS operatingUnitNames

            FROM focalships f

            LEFT JOIN focalship_operating_units fou
                ON fou.focalshipId = f.id

            LEFT JOIN operating_units ou
                ON ou.id = fou.operatingUnitId

            GROUP BY
                f.id,
                f.shortName,
                f.fullName,
                f.status

            ORDER BY f.fullName
        `);

        const formatted = rows.map(row => ({

    ...row,

    operatingUnitIds:
        row.operatingUnitIds
            ? row.operatingUnitIds
                  .split(",")
                  .map(Number)
            : [],

    operatingUnitNames:
        row.operatingUnitNames
            ? row.operatingUnitNames.split(",")
            : []

}));

res.json(formatted);

    } catch (err) {

        console.error(err);

        res.status(500).json({
            success: false,
            message: "Unable to load focalships."
        });

    }
});

// ==========================
// GET ALL PAPS
// ==========================
router.get("/paps", async (req, res) => {
    try {

        const [rows] = await db.query(`
            SELECT

                p.id,
                p.name,
                p.status,

                GROUP_CONCAT(
                    f.id
                    ORDER BY f.fullName
                ) AS focalshipIds,

                GROUP_CONCAT(
                    f.shortName
                    ORDER BY f.fullName
                ) AS focalshipNames

            FROM paps p

            LEFT JOIN pap_focalships pff
                ON pff.papId = p.id

            LEFT JOIN focalships f
                ON f.id = pff.focalshipId

            GROUP BY
                p.id,
                p.name,
                p.status

            ORDER BY p.name
        `);

        const formatted = rows.map(row => ({

            ...row,

            focalshipIds:
                row.focalshipIds
                    ? row.focalshipIds
                          .split(",")
                          .map(Number)
                    : [],

            focalshipNames:
                row.focalshipNames
                    ? row.focalshipNames.split(",")
                    : []

        }));

        res.json(formatted);

    } catch (err) {

        console.error(err);

        res.status(500).json({
            success: false,
            message: "Unable to load PAPs."
        });

    }
});

// ======================================================
// GET ALL KPIs
// ======================================================

router.get("/kpis", async (req, res) => {

    try {

        const [rows] = await db.query(`
            SELECT
                k.id,
                k.name,
                k.papId,
                p.name AS papName,
                k.focalshipId,
                f.shortName AS focalshipShortName,
                f.fullName AS focalshipFullName,
                k.status,
                k.created_at
            FROM kpis k

            INNER JOIN paps p
                ON p.id = k.papId

            INNER JOIN focalships f
                ON f.id = k.focalshipId

            ORDER BY
                p.name,
                k.name
        `);

        res.json(rows);

    } catch (err) {

        console.error(err);

        res.status(500).json({
            success: false,
            message: "Unable to load KPIs."
        });

    }

});

// ======================================================
// GET ALL Timelines
// ======================================================
router.get("/timelines", async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT
                id,
                name,
                description,
                status,
                created_at
            FROM timelines
            ORDER BY name
        `);

        res.json(rows);

    } catch (err) {
        console.error(err);

        res.status(500).json({
            success: false,
            message: "Unable to load Timelines."
        });
    }
});

router.post("/timelines", async (req, res) => {
    try {
        const {
            name,
            description,
            status = "ACTIVE"
        } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Timeline name is required."
            });
        }

        if (!["ACTIVE", "INACTIVE"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid Timeline status."
            });
        }

        const [existing] = await db.query(
            `
            SELECT id
            FROM timelines
            WHERE LOWER(name) = LOWER(?)
            `,
            [name.trim()]
        );

        if (existing.length > 0) {
            return res.status(400).json({
                success: false,
                message: "Timeline already exists."
            });
        }

        const [result] = await db.query(
            `
            INSERT INTO timelines (
                name,
                description,
                status
            )
            VALUES (?, ?, ?)
            `,
            [
                name.trim(),
                description ? description.trim() : null,
                status
            ]
        );

        res.status(201).json({
            success: true,
            message: "Timeline added successfully.",
            id: result.insertId
        });

    } catch (err) {
        console.error(err);

        res.status(500).json({
            success: false,
            message: "Unable to add Timeline."
        });
    }
});

router.put("/timelines/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const {
            name,
            description,
            status
        } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Timeline name is required."
            });
        }

        if (!["ACTIVE", "INACTIVE"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid Timeline status."
            });
        }

        const [existing] = await db.query(
            `
            SELECT id
            FROM timelines
            WHERE LOWER(name) = LOWER(?)
            AND id <> ?
            `,
            [name.trim(), id]
        );

        if (existing.length > 0) {
            return res.status(400).json({
                success: false,
                message: "Timeline already exists."
            });
        }

        const [result] = await db.query(
            `
            UPDATE timelines
            SET
                name = ?,
                description = ?,
                status = ?
            WHERE id = ?
            `,
            [
                name.trim(),
                description ? description.trim() : null,
                status,
                id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Timeline not found."
            });
        }

        res.json({
            success: true,
            message: "Timeline updated successfully."
        });

    } catch (err) {
        console.error(err);

        res.status(500).json({
            success: false,
            message: "Unable to update Timeline."
        });
    }
});


router.patch("/timelines/:id/status", async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!["ACTIVE", "INACTIVE"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid Timeline status."
            });
        }

        const [result] = await db.query(
            `
            UPDATE timelines
            SET status = ?
            WHERE id = ?
            `,
            [status, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Timeline not found."
            });
        }

        res.json({
            success: true,
            message: "Timeline status updated successfully."
        });

    } catch (err) {
        console.error(err);

        res.status(500).json({
            success: false,
            message: "Unable to update Timeline status."
        });
    }
});


// ======================================================
// ADD KPI
// ======================================================

router.post("/kpis", async (req, res) => {

    const connection = await db.getConnection();

    try {

        await connection.beginTransaction();

        const {
            name,
            papId,
            focalshipId,
            status
        } = req.body;

        // =========================================
        // VALIDATION
        // =========================================

        if (
            !name ||
            !papId ||
            !focalshipId
        ) {

            await connection.rollback();

            return res.status(400).json({
                success: false,
                message:
                    "KPI name, PAP and Focalship are required."
            });
        }

        // =========================================
        // CHECK PAP EXISTS
        // =========================================

        const [pap] = await connection.query(
            `
            SELECT id
            FROM paps
            WHERE id = ?
            `,
            [papId]
        );

        if (pap.length === 0) {

            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: "Selected PAP does not exist."
            });
        }

        // =========================================
        // CHECK FOCALSHIP EXISTS
        // =========================================

        const [focalship] = await connection.query(
            `
            SELECT id
            FROM focalships
            WHERE id = ?
            `,
            [focalshipId]
        );

        if (focalship.length === 0) {

            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: "Selected Focalship does not exist."
            });
        }

// =========================================
// VERIFY PAP ↔ FOCALSHIP RELATIONSHIP
// =========================================

const [papFocalship] = await connection.query(
    `
    SELECT papId, focalshipId
    FROM pap_focalships
    WHERE papId = ?
    AND focalshipId = ?
    `,
    [
        papId,
        focalshipId
    ]
);

if (papFocalship.length === 0) {

    await connection.rollback();

    return res.status(400).json({
        success: false,
        message:
            "Selected Focalship is not assigned to the selected PAP."
    });

}

        // =========================================
        // CHECK DUPLICATE KPI
        // =========================================

        const [existing] = await connection.query(
            `
            SELECT id
            FROM kpis
            WHERE name = ?
            AND papId = ?
            AND focalshipId = ?
            `,
            [
                name.trim(),
                papId,
                focalshipId
            ]
        );

        if (existing.length > 0) {

            await connection.rollback();

            return res.json({
                success: false,
                message:
                    "This KPI already exists under the selected PAP and Focalship."
            });
        }

        // =========================================
        // INSERT KPI
        // =========================================

        await connection.query(
            `
            INSERT INTO kpis
            (
                name,
                papId,
                focalshipId,
                status
            )
            VALUES (?, ?, ?, ?)
            `,
            [
                name.trim(),
                papId,
                focalshipId,
                status || "ACTIVE"
            ]
        );

        // =========================================
        // COMMIT
        // =========================================

        await connection.commit();

        res.json({
            success: true,
            message: "KPI added successfully."
        });

    } catch (err) {

        await connection.rollback();

        console.error(err);

        res.status(500).json({
            success: false,
            message: "Unable to add KPI."
        });

    } finally {

        connection.release();

    }

});

// ======================================================
// UPDATE KPI
// ======================================================

router.put("/kpis/:id", async (req, res) => {

    const connection = await db.getConnection();

    try {

        await connection.beginTransaction();

        const { id } = req.params;

        const {
            name,
            papId,
            focalshipId,
            status
        } = req.body;

        // =========================================
        // VALIDATION
        // =========================================

        if (
            !name ||
            !papId ||
            !focalshipId
        ) {

            await connection.rollback();

            return res.status(400).json({
                success: false,
                message:
                    "KPI name, PAP and Focalship are required."
            });
        }

        // =========================================
        // CHECK KPI EXISTS
        // =========================================

        const [existingKPI] = await connection.query(
            `
            SELECT id
            FROM kpis
            WHERE id = ?
            `,
            [id]
        );

        if (existingKPI.length === 0) {

            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "KPI not found."
            });
        }

        // =========================================
        // CHECK PAP EXISTS
        // =========================================

        const [pap] = await connection.query(
            `
            SELECT id
            FROM paps
            WHERE id = ?
            `,
            [papId]
        );

        if (pap.length === 0) {

            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: "Selected PAP does not exist."
            });
        }

        // =========================================
        // CHECK FOCALSHIP EXISTS
        // =========================================

        const [focalship] = await connection.query(
            `
            SELECT id
            FROM focalships
            WHERE id = ?
            `,
            [focalshipId]
        );

        if (focalship.length === 0) {

            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: "Selected Focalship does not exist."
            });
        }

// =========================================
// VERIFY PAP ↔ FOCALSHIP RELATIONSHIP
// =========================================

const [papFocalship] = await connection.query(
    `
    SELECT papId, focalshipId
    FROM pap_focalships
    WHERE papId = ?
    AND focalshipId = ?
    `,
    [
        papId,
        focalshipId
    ]
);

if (papFocalship.length === 0) {

    await connection.rollback();

    return res.status(400).json({
        success: false,
        message:
            "Selected Focalship is not assigned to the selected PAP."
    });

}


        // =========================================
        // CHECK DUPLICATE KPI
        // =========================================

        const [duplicate] = await connection.query(
            `
            SELECT id
            FROM kpis
            WHERE name = ?
            AND papId = ?
            AND focalshipId = ?
            AND id <> ?
            `,
            [
                name.trim(),
                papId,
                focalshipId,
                id
            ]
        );

        if (duplicate.length > 0) {

            await connection.rollback();

            return res.json({
                success: false,
                message:
                    "This KPI already exists under the selected PAP and Focalship."
            });
        }

        // =========================================
        // UPDATE KPI
        // =========================================

        await connection.query(
            `
            UPDATE kpis
            SET
                name = ?,
                papId = ?,
                focalshipId = ?,
                status = ?
            WHERE id = ?
            `,
            [
                name.trim(),
                papId,
                focalshipId,
                status || "ACTIVE",
                id
            ]
        );

        // =========================================
        // COMMIT
        // =========================================

        await connection.commit();

        res.json({
            success: true,
            message: "KPI updated successfully."
        });

    } catch (err) {

        await connection.rollback();

        console.error(err);

        res.status(500).json({
            success: false,
            message: "Unable to update KPI."
        });

    } finally {

        connection.release();

    }

});

// =========================================
// UPDATE KPI STATUS
// =========================================

router.patch("/kpis/:id/status", async (req, res) => {

    try {

        const { id } = req.params;
        const { status } = req.body;

        // =========================================
        // VALIDATE STATUS
        // =========================================

        if (!["ACTIVE", "INACTIVE"].includes(status)) {

            return res.status(400).json({
                success: false,
                message: "Invalid KPI status."
            });

        }

        // =========================================
        // UPDATE STATUS
        // =========================================

        const [result] = await db.query(
            `
            UPDATE kpis
            SET status = ?
            WHERE id = ?
            `,
            [
                status,
                id
            ]
        );

        // =========================================
        // CHECK KPI EXISTS
        // =========================================

        if (result.affectedRows === 0) {

            return res.status(404).json({
                success: false,
                message: "KPI not found."
            });

        }

        // =========================================
        // SUCCESS
        // =========================================

        res.json({
            success: true,
            message: "KPI status updated successfully."
        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            success: false,
            message: "Unable to update KPI status."
        });

    }

});
// ======================================================
// ADD PAP
// ======================================================

router.post("/paps", async (req, res) => {

    const connection = await db.getConnection();

    try {

        await connection.beginTransaction();

        const {
            name,
            focalshipIds,
            status
        } = req.body;

        // =========================================
        // VALIDATION
        // =========================================

        if (
            !name ||
            !Array.isArray(focalshipIds) ||
            focalshipIds.length === 0
        ) {

            await connection.rollback();

            return res.status(400).json({
                success: false,
                message:
                    "PAP name and at least one Focalship are required."
            });
        }

        // =========================================
        // CHECK DUPLICATE PAP
        // =========================================

        const [existing] = await connection.query(
            `
            SELECT id
            FROM paps
            WHERE name = ?
            `,
            [name.trim()]
        );

        if (existing.length > 0) {

            await connection.rollback();

            return res.json({
                success: false,
                message: "PAP already exists."
            });
        }

        // =========================================
        // INSERT PAP
        // =========================================

        const [result] = await connection.query(
            `
            INSERT INTO paps
            (
                name,
                status
            )
            VALUES (?, ?)
            `,
            [
                name.trim(),
                status || "ACTIVE"
            ]
        );

        const papId = result.insertId;

        // =========================================
        // INSERT FOCALSHIP ASSIGNMENTS
        // =========================================

        for (const focalshipId of focalshipIds) {

            await connection.query(
                `
                INSERT INTO pap_focalships
                (
                    papId,
                    focalshipId
                )
                VALUES (?, ?)
                `,
                [
                    papId,
                    focalshipId
                ]
            );

        }

        // =========================================
        // COMMIT
        // =========================================

        await connection.commit();

        res.json({
            success: true,
            message: "PAP added successfully."
        });

    } catch (err) {

        await connection.rollback();

        console.error(err);

        res.status(500).json({
            success: false,
            message: "Unable to add PAP."
        });

    } finally {

        connection.release();

    }

});


// ======================================================
// UPDATE PAP
// ======================================================

router.put("/paps/:id", async (req, res) => {

    const connection = await db.getConnection();

    try {

        await connection.beginTransaction();

        const { id } = req.params;

        const {
            name,
            focalshipIds,
            status
        } = req.body;

        // =========================================
        // VALIDATION
        // =========================================

        if (
            !name ||
            !Array.isArray(focalshipIds) ||
            focalshipIds.length === 0
        ) {

            await connection.rollback();

            return res.status(400).json({
                success: false,
                message:
                    "PAP name and at least one Focalship are required."
            });
        }

        // =========================================
        // CHECK PAP EXISTS
        // =========================================

        const [existingPAP] = await connection.query(
            `
            SELECT id
            FROM paps
            WHERE id = ?
            `,
            [id]
        );

        if (existingPAP.length === 0) {

            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "PAP not found."
            });
        }

        // =========================================
        // CHECK DUPLICATE PAP NAME
        // =========================================

        const [duplicate] = await connection.query(
            `
            SELECT id
            FROM paps
            WHERE name = ?
            AND id <> ?
            `,
            [
                name.trim(),
                id
            ]
        );

        if (duplicate.length > 0) {

            await connection.rollback();

            return res.json({
                success: false,
                message: "Another PAP already uses this name."
            });
        }

        // =========================================
        // UPDATE PAP
        // =========================================

        await connection.query(
            `
            UPDATE paps
            SET
                name = ?,
                status = ?
            WHERE id = ?
            `,
            [
                name.trim(),
                status || "ACTIVE",
                id
            ]
        );

        // =========================================
        // REMOVE OLD FOCALSHIP ASSIGNMENTS
        // =========================================

        await connection.query(
            `
            DELETE FROM pap_focalships
            WHERE papId = ?
            `,
            [id]
        );

        // =========================================
        // INSERT NEW FOCALSHIP ASSIGNMENTS
        // =========================================

        for (const focalshipId of focalshipIds) {

            await connection.query(
                `
                INSERT INTO pap_focalships
                (
                    papId,
                    focalshipId
                )
                VALUES (?, ?)
                `,
                [
                    id,
                    focalshipId
                ]
            );

        }

        // =========================================
        // COMMIT
        // =========================================

        await connection.commit();

        res.json({
            success: true,
            message: "PAP updated successfully."
        });

    } catch (err) {

        await connection.rollback();

        console.error(err);

        res.status(500).json({
            success: false,
            message: "Unable to update PAP."
        });

    } finally {

        connection.release();

    }

});


// ======================================================
// UPDATE PAP STATUS
// ======================================================

router.patch("/paps/:id/status", async (req, res) => {

    try {

        const { id } = req.params;
        const { status } = req.body;

        // =========================================
        // VALIDATION
        // =========================================

        if (!["ACTIVE", "INACTIVE"].includes(status)) {

            return res.status(400).json({
                success: false,
                message: "Invalid PAP status."
            });

        }

        // =========================================
        // UPDATE STATUS
        // =========================================

        const [result] = await db.query(
            `
            UPDATE paps
            SET status = ?
            WHERE id = ?
            `,
            [
                status,
                id
            ]
        );

        // =========================================
        // CHECK PAP EXISTS
        // =========================================

        if (result.affectedRows === 0) {

            return res.status(404).json({
                success: false,
                message: "PAP not found."
            });

        }

        // =========================================
        // SUCCESS
        // =========================================

        res.json({
            success: true,
            message: "PAP status updated successfully."
        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            success: false,
            message: "Unable to update PAP status."
        });

    }

});
// ======================================================
// ADD FOCALSHIP
// ======================================================

router.post("/focalships", async (req, res) => {

    const connection = await db.getConnection();

    try {

        await connection.beginTransaction();

       // =========================================
// READ REQUEST
// =========================================

const {

    shortName,

    fullName,

    operatingUnitIds,

    status

} = req.body;
// =========================================
// VALIDATION
// =========================================

if (

    !shortName ||

    !fullName ||

    !Array.isArray(operatingUnitIds) ||

    operatingUnitIds.length === 0

) {

    return res.status(400).json({

        success: false,

        message:
            "Short Name, Full Name and at least one Operating Unit are required."

    });

}

// =========================================
// CHECK DUPLICATES
// =========================================

const [existing] = await connection.query(
    `
    SELECT id
    FROM focalships
    WHERE shortName = ?
       OR fullName = ?
    `,
    [
        shortName.trim(),
        fullName.trim()
    ]
);

if (existing.length > 0) {

    return res.json({

        success: false,

        message:
            "Focalship already exists."

    });

}

// =========================================
// INSERT FOCALSHIP
// =========================================

const [result] = await connection.query(
    `
    INSERT INTO focalships
    (
        shortName,
        fullName,
        status
    )
    VALUES (?, ?, ?)
    `,
    [
        shortName.trim(),
        fullName.trim(),
        status || "ACTIVE"
    ]
);

const focalshipId = result.insertId;

// =========================================
// INSERT OPERATING UNIT ASSIGNMENTS
// =========================================

for (const operatingUnitId of operatingUnitIds) {

    await connection.query(
        `
        INSERT INTO focalship_operating_units
        (
            focalshipId,
            operatingUnitId
        )
        VALUES (?, ?)
        `,
        [
            focalshipId,
            operatingUnitId
        ]
    );

}

        await connection.commit();

        res.json({
            success: true,
            message: "Focalship added successfully."
        });

    } catch (err) {

        await connection.rollback();

        console.error(err);

        res.status(500).json({
            success: false,
            message: "Unable to add focalship."
        });

    } finally {

        connection.release();

    }

});

// ======================================================
// UPDATE FOCALSHIP
// ======================================================

router.put("/focalships/:id", async (req, res) => {

    const connection = await db.getConnection();

    try {

        await connection.beginTransaction();

        const { id } = req.params;

        const {
            shortName,
            fullName,
            operatingUnitIds,
            status
        } = req.body;

        // =========================================
        // VALIDATION
        // =========================================

        if (
            !shortName ||
            !fullName ||
            !Array.isArray(operatingUnitIds) ||
            operatingUnitIds.length === 0
        ) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message:
                    "Short Name, Full Name and at least one Operating Unit are required."
            });
        }

        // =========================================
        // CHECK FOCALSHIP EXISTS
        // =========================================

        const [existingFocalship] = await connection.query(
            `
            SELECT id
            FROM focalships
            WHERE id = ?
            `,
            [id]
        );

        if (existingFocalship.length === 0) {

            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Focalship not found."
            });
        }

        // =========================================
        // CHECK DUPLICATE SHORT/FULL NAME
        // =========================================

        const [duplicate] = await connection.query(
            `
            SELECT id
            FROM focalships
            WHERE
                (shortName = ? OR fullName = ?)
                AND id <> ?
            `,
            [
                shortName.trim(),
                fullName.trim(),
                id
            ]
        );

        if (duplicate.length > 0) {

            await connection.rollback();

            return res.json({
                success: false,
                message: "Another Focalship already uses this Short Name or Full Name."
            });
        }

        // =========================================
        // UPDATE FOCALSHIP
        // =========================================

        await connection.query(
            `
            UPDATE focalships
            SET
                shortName = ?,
                fullName = ?,
                status = ?
            WHERE id = ?
            `,
            [
                shortName.trim(),
                fullName.trim(),
                status || "ACTIVE",
                id
            ]
        );

        // =========================================
        // REMOVE OLD OPERATING UNIT ASSIGNMENTS
        // =========================================

        await connection.query(
            `
            DELETE FROM focalship_operating_units
            WHERE focalshipId = ?
            `,
            [id]
        );

        // =========================================
        // INSERT NEW OPERATING UNIT ASSIGNMENTS
        // =========================================

        for (const operatingUnitId of operatingUnitIds) {

            await connection.query(
                `
                INSERT INTO focalship_operating_units
                (
                    focalshipId,
                    operatingUnitId
                )
                VALUES (?, ?)
                `,
                [
                    id,
                    operatingUnitId
                ]
            );

        }

        // =========================================
        // COMMIT
        // =========================================

        await connection.commit();

        res.json({
            success: true,
            message: "Focalship updated successfully."
        });

    } catch (err) {

        await connection.rollback();

        console.error(err);

        res.status(500).json({
            success: false,
            message: "Unable to update focalship."
        });

    } finally {

        connection.release();

    }

});

router.post("/operating-units", async (req, res) => {
    try {

        const { code, name, status } = req.body;

        if (!code || !name) {
            return res.status(400).json({
                success: false,
                message: "Code and Operating Unit are required."
            });
        }

        // =========================================
        // CHECK FOR DUPLICATE CODE OR NAME
        // =========================================

        const [existing] = await db.query(
            `
            SELECT id
            FROM operating_units
            WHERE code = ?
               OR name = ?
            `,
            [code.trim(), name.trim()]
        );

        if (existing.length > 0) {
            return res.json({
                success: false,
                message: "Operating Unit already exists."
            });
        }


        // =========================================
        // INSERT NEW OPERATING UNIT
        // =========================================

        await db.query(
            `
            INSERT INTO operating_units
            (
                code,
                name,
                status
            )
            VALUES (?, ?, ?)
            `,
            [
                code.trim(),
                name.trim(),
                status || "ACTIVE"
            ]
        );

        res.json({
            success: true,
            message: "Operating Unit added successfully."
        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            success: false,
            message: "Unable to add operating unit."
        });

    }
});

router.put("/operating-units/:id", async (req, res) => {
    try {

        const { id } = req.params;
        const { code, name, status } = req.body;

        if (!code || !name) {
            return res.status(400).json({
                success: false,
                message: "Code and Operating Unit are required."
            });
        }

        // =========================================
        // CHECK FOR DUPLICATE CODE OR NAME
        // (excluding the current record)
        // =========================================

        const [existing] = await db.query(
            `
            SELECT id
            FROM operating_units
            WHERE (code = ? OR name = ?)
              AND id <> ?
            `,
            [
                code.trim(),
                name.trim(),
                id
            ]
        );

        if (existing.length > 0) {
            return res.json({
                success: false,
                message: "Another Operating Unit already uses this Code or Name."
            });
        }

        // =========================================
        // UPDATE
        // =========================================

        await db.query(
            `
            UPDATE operating_units
            SET
                code = ?,
                name = ?,
                status = ?
            WHERE id = ?
            `,
            [
                code.trim(),
                name.trim(),
                status,
                id
            ]
        );

        res.json({
            success: true,
            message: "Operating Unit updated successfully."
        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            success: false,
            message: "Unable to update Operating Unit."
        });

    }
});

router.patch("/operating-units/:id/status", async (req, res) => {
    try {

        const { id } = req.params;
        const { status } = req.body;

        await db.query(
            `
            UPDATE operating_units
            SET status = ?
            WHERE id = ?
            `,
            [
                status,
                id
            ]
        );

        res.json({
            success: true,
            message: "Operating Unit status updated."
        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            success: false,
            message: "Unable to update status."
        });

    }
});

// ======================================================
// UPDATE FOCALSHIP STATUS
// ======================================================

router.patch("/focalships/:id/status", async (req, res) => {
    try {

        const { id } = req.params;
        const { status } = req.body;

        if (!["ACTIVE", "INACTIVE"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid Focalship status."
            });
        }

        const [result] = await db.query(
            `
            UPDATE focalships
            SET status = ?
            WHERE id = ?
            `,
            [
                status,
                id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Focalship not found."
            });
        }

        res.json({
            success: true,
            message: "Focalship status updated."
        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            success: false,
            message: "Unable to update Focalship status."
        });

    }
});
module.exports = router;
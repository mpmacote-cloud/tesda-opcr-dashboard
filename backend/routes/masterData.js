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